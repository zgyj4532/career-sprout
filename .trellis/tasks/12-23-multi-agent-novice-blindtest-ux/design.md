# Technical Design — 五智能体盲测、全栈防呆重构、API 降内存提速与压缩诊断日志

## 1. Architecture & Layer Boundaries

- **Frontend (`frontend/src/campus/`)**:
  - 严格维持 `VITE_APP_PROFILE=campus-local` 配置期别名隔离（`@app-entry` / `@app-styles`），仅使用 React 19 + 原生 CSS（Botanical Editorial Studio 视觉变量），零引入 Tailwind/Radix 或停用上游模块。
  - `.eb-sheet` A4 简历预览纸面继续保持 `color-scheme: light` 与选择器隔离（`:not(.eb-sheet *)`）。
- **Backend (`backend/src/`)**:
  - 维持单写进程（single-writer container, `mem_limit: 768m`）与独立 MongoDB（无跨集合事务）的幂等凭据（`saveReceipts` / `confirmationReceipts` / `CampusResumeTombstone`）架构，在此基础上做投影瘦身、查询并行化、读取自愈与状态机入口扩充。
- **Diagnostics & Deployment (`backend/src/utils/diagnostics.js`, `scripts/local/triage-logs.mjs`, `deploy/career-sprout/compose.yml`, `compose.local.yml`)**:
  - 严守隐私红线：日志仅允许固定白名单结构化元数据，绝不写入用户姓名、邮箱、简历/对话原文、音频字节、Prompt 或密钥。

## 2. Five-Agent Blind-Test Harness Design

1. **真实界面快照与交互上下文提取**：
   - 在本地启动校园端服务（开发旁路 `DEV_BYPASS_AUTH=true` + 本地隔离测试账号），采集核心路由（`/`、`/discovery` 弹窗与会话及总结页、`/resume` 编辑/导入/版本/模板四视图、`/jd` 列表/截图/录入/差距、`/interview` 准备单/答题间/反馈报告、`/profile` 四分栏、`/history` 及典型错误卡片）的真实渲染可见文案、按钮层级、表单字段与错误反馈包（脱敏合成测试数据）。
   - 同时支持智能体在只读约束下直接检视 `frontend/src/campus/` 页面与真实 HTTP 响应（禁止读取 `.trellis/`、PRD 或内部规范，确保“真盲测”）。
2. **五种差异化大一/大二学生人设分工**：
   - **Agent 1 (`agy:gemini` · `gemini-4-neon-medium`)**：大一刚入学零简历纯小白——从首页破冰、点击“没简历也可以给我讲讲你感兴趣的事”到聊完保存资料，检验是否全程零门槛、零迷路。
   - **Agent 2 (`agy:claude-opus` · `claude-opus-5-5-medium`)**：只有一门课程小组作业的“懒鬼型”大一学生——直接进「做简历」写两句话、试 AI 润色、保存并导出，检验是否出现按钮选择困难症或看不懂的版本术语。
   - **Agent 3 (`omp:gpt` · `custom/gpt-6.3-astra` / `gpt-6.2-sol`)**：想找第一份暑期实习但看不懂行话的大二学生——体验「找个方向」（岗位截图/手动录入、技能匹配差距）与「了解自己」（个人档案四分栏），挑出所有像后台管理系统或程序员黑话的文案与交互。
   - **Agent 4 (`omp:deepseek` · `deepseek/deepseek-v4-flash-vision-exp` / `deepseek-v4-pro`)**：已有两份社团/兼职旧简历草稿的大二学生——体验「简历导入确认」与「练面试 + 面试成绩反馈报告」，检验导入目标选择、准备单衔接以及分数解释是否傻瓜易懂。
   - **Agent 5 (`omp:grok` · `grok/grok-4.7`)**：“手滑爱点错/断网焦虑型”大一大二学生——专门挑刺所有表单漏填报错、冲突提示、AI/OCR 暂不可用、重复点击与未知保存恢复提示，检验报错卡片是否让人慌张或看不懂下一步。
3. **共识聚合规则**：
   - 将 5 份原始报告写入 `research/blindtest-raw-<agent>.md`，汇总至 `research/blindtest-synthesis.md`，按 P0（阻断/死胡同/严重困惑）、P1（行话/认知过载/缺少下一步引导）、P2（细节润色）分级并映射到具体修改点。

## 3. Backend API Memory & Latency Optimization Contracts

1. **`GET /api/campus/imports` (`backend/src/campus/imports.js`)**:
   - 列表查询改为：
     ```js
     const [drafts, total] = await Promise.all([
       CampusImportDraft.find(filter)
         .sort({ createdAt: -1, _id: -1 })
         .skip((page - 1) * limit)
         .limit(limit)
         .select('-blocks -modelState')
         .lean(),
       CampusImportDraft.countDocuments(filter),
     ])
     ```
   - 批量查询关联台账：
     ```js
     const ledgers = drafts.length
       ? await CampusConfirmLedger.find({ draftId: { $in: drafts.map((d) => d._id) }, userId: req.user.uid })
           .select('draftId status leaseUntil errorCode cachePending frozen.resumeId frozen.resumeTitle frozen.material.summary frozen.material.experiences frozen.material.skills')
           .lean()
       : []
     ```
   - 以 `Map<string, ledger>` 传入 `draftView(draft, { detail: false, ledger, ledgerPreloaded: true })`，将数据库往返从 `2 + N`（最多 22 次）降至 **2 次并行 + 1 次批量（共 2 轮 RTT）**，且完全不把数万字 `blocks` 与 `modelState` 载入 V8 堆。
2. **`previewConfirmation` 投影瘦身 (`backend/src/campus/importConfirm.js`)**:
   - 新增 `importResumeChoices(uid)`：`Resume.find({ userId: uid, deleting: { $ne: true } }).sort({ lastModified: -1 }).select('_id title').lean()`；`previewConfirmation` 仅拉取 `_id` 与 `title`，避免每次打开导入确认页都将用户全部简历正文载入内存。`freeze()` 写入阶段仅按需拉取目标 `selectedId` 简历全文（或检查计数）。
3. **高频接口并行化与轻量摘要投影**:
   - `ownMaterial(user)` (`growth.js`): `Promise.all([readFreshProfile(user.uid), CampusStudent.findOne({ uid: user.uid }).select('-confirmationReceipts').lean()])`。
   - `GET /api/campus/jobs` (`growth.js`): `Promise.all([CampusJob.find(filter)...select('-saveReceipts').lean(), CampusJob.countDocuments(filter)])`。
   - `GET /api/resumes` (`routes/resume.js`): `Promise.all([Resume.countDocuments(...), Resume.find(...)...select(summary ? 'title jobRole revision contentRevision createdAt lastModified pdfUrl' : '-saveReceipts').lean()])`；当 `req.query.summary === '1'` 时跳过 `originalText` / `enhancedText` / `customSections` 传输，`HomePage.jsx` 改用 `/api/resumes?sort=-lastModified&limit=1&summary=1`。
   - `GET /api/campus/jobs/images` (`jobImages.js`): 增加 `.select('-modelState').lean()`。
4. **`/api/health` Redis 单例复用 (`backend/src/campusServer.js`)**:
   - 维护模块级 `healthRedisClient` + `healthRedisUrl` 单例（`lazyConnect: true, maxRetriesPerRequest: 1, enableOfflineQueue: false`），连接存活时直接 `ping()`，断连或 URL 变更时安全重建，并在 `startCampusServer` 的 `shutdown` 及导出的 `closeHealthRedis()` 中关闭；`/api/health` 使用 `Promise.all([connectDB().then(checkDBHealth), checkRedisHealth()])` 并行探测。
5. **`CampusSaveOperation` 载荷瘦身与过期清理 (`backend/src/campus/materialSave.js`)**:
   - `finishSave()` 将 `status` 置为 `'completed'` 并写入 `result` 后，通过 `$unset: { 'frozen.document': 1, 'frozen.update': 1, 'frozen.filter': 1 }` 释放台账中重复保存的 20KB+ 简历/岗位大文档（保留 `frozen.owner`、`frozen.receipt`、`frozen.create` 与 `result` 供 `recoverSave` 幂等返回），并节流异步清理 `updatedAt < now - 7d` 且 `status in ['completed', 'cancelled']` 的历史操作台账（绝不触碰 `CampusResumeTombstone`）。

## 4. Confirmation State Machine & Self-Healing Contracts

1. **导入确认支持「新建独立简历」(`importConfirm.js` & `ImportConfirm.jsx`)**:
   - 请求契约扩展：`POST /api/campus/imports/:id/confirm` 接受可选布尔字段 `createNew?: boolean`。
   - 当 `body.createNew === true` 时：即使账号下已有 `>= 1` 份简历，`freeze()` 也走新建简历分支（使用 `body.resumeTitle || draft.filename` 生成新 `Resume`），并在 `targetAlive` 中按 `plan.createNew` 区分“并发意外重复新建”与“用户明确新建独立简历”，保持同一 `draftId` 幂等冻结 ID（`stableImportId(String(draft._id), 'resume')`）绝不重复创建两份！
   - 前端 `ImportConfirm.jsx`：当 `choices.length > 0` 时，提供直观单选/下拉：可选择任一已有简历（“补充到已有简历《xxx》（只补空位，不改原文）”），也可选择 **`__new__`（“另存为一份新简历”）** 并展示新简历标题输入框；默认智能选中（1 份时默认该份，多份时也可一键选新建或目标简历，并在按钮旁用白话提示未选原因）。
2. **已落库凭据的读取幂等自愈 (`discoveryConfirmation.js` & `imports.js`)**:
   - `confirmationView(session)`：若 `ledger` 处于非 `completed` 状态且无活跃租约（`!ledger.leaseUntil || ledger.leaseUntil <= now`），检查已加载的 `current.profile` 与 `current.student` 的 `confirmationReceipts` 是否已涵盖所有 `considered` 计划；若全部已落库，则原子收敛 `ledger.status = 'completed'` 并清除 `Interview.confirmationPending`，直接向前端返回 `status: 'completed'`，免除用户手动点击恢复。

## 5. Structured Diagnostics, Gzip Rotation & Maintainer Triage Design

1. **日志引擎重构 (`backend/src/utils/diagnostics.js`)**:
   - **安全字段扩充**：
     - `textFields` 新增 `'errorClass'`, `'hint'`（严格匹配 `/^[a-zA-Z0-9_./:* -]{1,120}$/`）。
     - `numberFields` 新增 `'rssMb'`, `'heapUsedMb'`。
     - 内置纯白名单映射 `inferDiagnosticHint(code, status, stage)`（例如 `AI_KEY_MISSING -> 'configure_ai_provider_key'`, `OCR_UNAVAILABLE -> 'configure_dashscope_api_key'`, `OCR_TIMEOUT -> 'check_dashscope_network_or_retry'`, `DATABASE_UNAVAILABLE -> 'check_mongodb_service'`, `REVISION_CONFLICT -> 'client_refresh_latest_revision'`, `SCANNED_PAGE_LIMIT -> 'split_pdf_under_5_scanned_pages'`）。
   - **请求级全链路聚合**：
     - 在 `requestDiagnostics` 中拦截 `res.json` 错误响应体，将 `res.locals.diagnosticCode = code`、`res.locals.diagnosticStage` 记录在请求上下文中；`res.once('finish')` 输出 `request.completed` 时，若 `status >= 400` 或 `durationMs >= 1000`，自动附带 `code`、`stage`、`hint`、`rssMb`、`heapUsedMb`。
   - **低开销写入 + Gzip 自动压缩 + 容量封顶**：
     - 进程内缓存已创建的 `directory`、当前活跃文件 `activeFile`、`activeDay` 与 `activeBytes`（仅首次启动做一次 `statSync` 初始化，日常每行日志零 `statSync`！）。
     - 当 `activeBytes + lineBytes > maxSegmentBytes`（默认 `2 MiB`，可通过 `CAMPUS_LOG_SEGMENT_BYTES` 配置）或跨自然日时触发轮转：
       1. 将当前活跃文件原子重命名为临时待压缩文件，立即开启新活跃文件；
       2. 使用 `node:zlib` `gzipSync`（或异步 `gzip`）压缩生成 `<name>.jsonl.<YYYYMMDD-HHmmss-seq>.gz`（权限 `0o600`）并删除未压缩源分片，同时自动压缩或清理旧版遗留的 `.1/.2/.3` 明文分片；
       3. 按修改时间排序所有 `.gz` 历史分片，超出 `CAMPUS_LOG_MAX_FILES`（默认 `10`）或累计超过 `CAMPUS_LOG_MAX_BYTES`（默认 `20 * 1024 * 1024`，20 MiB）的最旧归档立即 `unlink`，从根本上杜绝磁盘膨胀。
     - 导出 `flushDiagnostics()` 与 `rotateDiagnosticsNow()` 供优雅关停与单元测试确定性验证。
2. **容器日志防爆盘 (`deploy/career-sprout/compose.yml` & `compose.local.yml`)**:
   - 为所有容器服务统一配置 `logging: { driver: "json-file", options: { "max-size": "10m", "max-file": "5", "compress": "true" } }`，单个容器最多占用约 50MB Docker 标准输出日志。
3. **维护者一键排障工具 (`scripts/local/triage-logs.mjs` / `npm run logs:triage`)**:
   - 纯 Node 内置模块（`node:fs`, `node:zlib`, `node:readline`）实现，零新增第三方依赖；支持读取 `logs/*.jsonl` 与 `logs/*.jsonl.*.gz`，支持 `--request-id <uuid>`、`--code <CODE>`、`--errors`、`--limit <N>`，格式化输出时间线、阶段、内存水位与修复建议 `hint`。

## 6. Foolproof Error Card & Novice UI Simplification Design

1. **全路由错误信封与三段式报错卡 (`frontend/src/campus/api.js`, `RequestError.jsx`, `validation.js`)**:
   - `api.js`：只要响应含合法大写错误码 `payload?.code` 且为校园后端发出的受控中文 `safeMessage` / `message`（当 `response.headers.get('X-Request-ID')` 存在且不含原始堆栈/英文异常特征时，或命中完整扩充后的 `ERROR_GUIDE` 字典），一律展示精准白话指引。
   - `ERROR_GUIDE` 为每类错误码定义结构化 `{ title, reassurance, nextStep }`：
     - `title`：大白话说明出了什么事（如“这份简历刚才在别的窗口改过了”）；
     - `reassurance`：定心丸（如“放心，你刚才写的字一个都没丢”）；
     - `nextStep`：下一步具体点哪里（如“先复制保留你刚改的段落，刷新页面后再粘贴保存”）。
   - `RequestError.jsx`：清晰展示标题、定心丸提示、具体修改列表（`VALIDATION_FAILED`）、主恢复动作按钮，以及一行轻量的 `求助编号：xxxxxxxx`（点击一键复制），完整 JSON 诊断仍折叠在 `<details>` 中供维护人员排障。
2. **盲测驱动的前端防呆减负**:
   - 保持所有既有语义可访问名称（`aria-label` / 按钮核心文本兼容现有测试套件或同步更新对应断言），在盲测汇总完成后对高频困惑点（如 `ResumePage` 8 种润色芯片渐进收纳、`ScoreBasis` 算法指标白话化、`JobsPage` 字段提示白话化、`DiscoveryReport` / `RoomReport` 下一步直达按钮）做精准手术式优化。

## 7. Operational & Rollback Considerations

- **数据库兼容性**：所有 MongoDB 文档结构保持向后兼容（仅新增可选请求参数 `createNew`、`?summary=1` 及裁剪已完成 `CampusSaveOperation` 内部快照），无需执行破坏性迁移脚本；回滚代码即可恢复原行为。
- **日志文件兼容性**：新生成的压缩日志为标准 `.gz` 格式，`zcat` / `gzip -dc` 与 `npm run logs:triage` 均可直接读取；目录权限保持 `0o700`、文件权限 `0o600`（兼容容器 `USER node`）。
