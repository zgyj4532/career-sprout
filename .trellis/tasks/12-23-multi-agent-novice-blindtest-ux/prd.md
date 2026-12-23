# 五智能体大一大二盲测、全栈傻瓜化防呆体验与后端降内存/日志压缩升级

## Goal

调用本机 5 种跨家族智能体（`agy:gemini`、`agy:claude-opus`、`omp:gpt`、`omp:deepseek`、`omp:grok`）模拟零求职经验的大一/大二学生对「职芽 · CareerSprout」进行**真实无先验盲测**，彻底排查并修复偏离**「懒鬼化、傻瓜化、防呆设计（包括出错时傻瓜也能一眼看懂怎么处理）」**初心的前后端交互与确认状态机卡点；同时完成**后端 API 降内存与响应提速**，并构建**面向维护者快速排障的结构化诊断日志与 Gzip 自动轮转压缩/防磁盘膨胀机制**，通过全量工程验证后向 `zgyj4532/career-sprout` 发起详尽的 GitHub Pull Request。

## Confirmed Facts & Decisions

- **产品初心基线**：
  - `10-19-effortless-career-experience` 与 `10-21-novice-usability-information-reduction` 确立核心准则：第一次使用不读说明也能开始（有简历就传、没材料就随口聊），减少填表门槛与信息过载，每步主动作清晰，同时保留未保存提醒、OCR 原件疑点核对、单写进程 CAS 防覆盖、墓碑防复活与权限隔离。
  - `12-22-campus-frontend-ui-redesign`（PR #15）确立「职芽编辑室（Botanical Editorial Studio）」视觉层（`frontend/src/campus/`，`VITE_APP_PROFILE=campus-local` 纯 CSS 配置期隔离，`.eb-sheet` A4 简历预览独立浅色隔离）。
- **已敲定的核心产品与技术决策（2026-12-23）**：
  1. **五大家族盲测阵容**：
     - **Gemini**：`C:\Users\ll\AppData\Local\agy\bin\agy.EXE --model gemini-4-neon-medium`（Google Gemini 4 Neon）
     - **Claude Opus**：`C:\Users\ll\AppData\Local\agy\bin\agy.EXE --model claude-opus-5-5-medium`（Anthropic Claude Opus 5.5，用户明确指定使用 `agy` 内置 Claude Opus 替代受 403 网关限制的外部 `claude.exe`）
     - **OMP · GPT**：`C:\Users\ll\.bun\bin\omp.exe --model custom/gpt-6.2-sol` / `custom/gpt-6.3-astra`（OpenAI GPT 系列）
     - **OMP · DeepSeek**：`C:\Users\ll\.bun\bin\omp.exe --model deepseek/deepseek-v4-flash-vision-exp` / `deepseek/deepseek-v4-pro`（DeepSeek 系列）
     - **OMP · Grok**：`C:\Users\ll\.bun\bin\omp.exe --model grok/grok-4.7`（xAI Grok 系列）
  2. **允许前后端接口与确认状态机联动重构**：在不削弱数据一致性与隐私隔离的前提下，同步简化阻碍新手理解的确认状态机与错误恢复链路。
  3. **后端 768m 内存预算与提速目标**：针对 `deploy/career-sprout/compose.yml:51` 的 `mem_limit: 768m` 约束，消除列表 N+1 查询、大文本水合与健康检查连接抖动。
  4. **日志双层防爆盘与极速排障**：同时治理应用层 `CAMPUS_LOG_DIR` JSONL 日志（轮转 `.gz` 压缩 + 文件数与总容量封顶 + 脱敏阶段/排障提示字段 + CLI 检索工具）与 Docker 容器标准输出日志上限。
  5. **PR 目标**：专用分支推送到 `fork`（`git@github.com:zgyj4532/career-sprout.git`），向 `zgyj4532/career-sprout` 的 `main` 发起中文 PR。

## Requirements

1. **R1 — 五智能体大一/大二真机视角盲测与共识归档**：
   - 在本地启动真实校园端环境（WSL `Ubuntu-24.04` MongoDB/Redis + 本地前后端），采集首页、兴趣交流、简历编辑/导入/版本/模板、岗位截图/录入/匹配、面试准备/答题/反馈、个人档案四分栏、历史档案及典型报错场景的真实渲染可见文案与交互链路。
   - 调用上述 5 个跨家族智能体，分别代入 5 类大一/大二学生画像（零简历纯小白、只有一门课作业的懒人、找首份实习看不懂行话的大二学生、有两份旧草稿想导入练面试的学生、手滑点错/断网焦虑型学生），在不读取 `.trellis/` 内部文档的前提下独立盲测并输出痛点与防呆建议。
   - 原始报告与优先级汇总归档至 `.trellis/tasks/12-23-multi-agent-novice-blindtest-ux/research/`。

2. **R2 — 前端懒鬼化、傻瓜化防呆体验修复（结合代码审计与盲测共识）**：
   - **消除工程/算法黑话**：清理面向学生的内部术语——包括 `ResumePage.jsx:421` 底栏版本术语、`InterviewFeedback.jsx:7-14` 与 `HistoryPage.jsx:117` 的“有效维度评分 / 有效权重 % / 归一化权重”、`JobsPage.jsx:441,447` 的“录入身份（不授予权限）/ 依据原文”等，改为大一大二秒懂的白话，技术计分细则收进按需展开的折叠说明。
   - **降低首屏选择过载**：在 `ResumePage.jsx:23-32, 381-399` 默认聚焦最省心的「一键综合润色」，将其余 7 种专项改法收纳为渐进展开的进阶选项，避免新手一进编辑区面对 8 个专业按钮无从下手。
   - **补齐完成后下一步闭环**：在 `DiscoveryReport.jsx:51, 82`（交流总结与资料保存后）和 `InterviewFeedback.jsx:30-51`（面试练完后）补充直达“带着经历去做简历 / 再练一轮”的明确主次动作，避免只留“回历史档案”造成断流。
   - 保持 Botanical Editorial Studio 视觉规范、移动端 `390px` 面板导航、`.eb-sheet` 纸面隔离及全部未保存离开守卫（`useUnsavedWork`）。

3. **R3 — 全路由三段式白话报错体系（出错也能一眼看懂）**：
   - **打通全路由安全中文错误映射**：修复 `frontend/src/campus/api.js:150-155` 仅放行 `/api/campus/` 消息导致 `/api/resumes/*`、`/api/interview/*`、`/api/user-profiles/*` 错误被吞成笼统提示的缺陷；统一后端 `globalErrorHandler.js:4-15` 与业务路由的安全中文错误信封。
   - **三段式傻瓜化报错卡**：升级 `RequestError.jsx:5-20`、`api.js:64-106`（包括重写 `REVISION_CONFLICT`“正文没有写回标题”等黑话）与 `validation.js:21-31`，每次出错清晰呈现：① **发生了什么（大白话原因）**、② **安心提示（已填文字/上传原件完好保留）**、③ **下一步点哪里（明确动作指引/重试按钮 + 可一键复制的简短求助编号，技术 JSON 保持默认折叠）**。

4. **R4 — 确认状态机减阻与幂等对账自愈**：
   - **解锁多简历导入新建通道**：重构 `backend/src/campus/importConfirm.js:41-50, 110-120` 与 `frontend/src/campus/components/ImportConfirm.jsx:25-30, 73`，新增可选 `createNew: true` 支持——当用户已有 `>= 1` 份简历时，既可选择“补充到已有简历（只补空位）”，也可明确选择**「另存为一份新简历」**，彻底消除已有 2+ 份简历时主确认按钮默认置灰与 `409 IMPORT_RESUME_REQUIRED` 死胡同，同时保持同一 `draftId` 确定性目标 ID 幂等防重。
   - **已落库凭据的读取自愈**：增强 `backend/src/campus/discoveryConfirmation.js:27-35` 与导入/保存状态读取，当目标文档已包含对应幂等凭据（`confirmationReceipts` / `saveReceipts`）且租约非活跃时，读取状态自动幂等收敛为已完成，减少用户因瞬时断网被卡在“结果未知/已冻结”恢复页。
   - 保持单写进程 CAS、冲突显式选择与 `CampusResumeTombstone` 防复活安全性零退步。

5. **R5 — 后端 API 降内存与响应提速优化**：
   - **`GET /api/campus/imports` 去 N+1 与大字段剥离**（`backend/src/campus/imports.js:84-116, 322-327`）：改用 `.select('-blocks -modelState').lean()`，并行执行 `countDocuments` 与单次批量 `CampusConfirmLedger.find({ draftId: { $in: ids } }).select(...).lean()`，消除每页最多 20 次 N+1 查询与数万字原文/模型检查点的 V8 堆水合。
   - **`previewConfirmation` 投影瘦身**（`backend/src/campus/importConfirm.js:33-50`）：候选简历列表仅查询 `.select('_id title').lean()`，避免预览时全量读取用户所有简历的 20KB+ 正文。
   - **高频读取并行化与轻量摘要投影**：`ownMaterial`（`growth.js:28-38`）、`GET /api/campus/jobs`（`growth.js:58-63`）、`GET /api/resumes`（`routes/resume.js:64-83`）全面改为 `Promise.all` 并剔除内部 `saveReceipts` / `confirmationReceipts` 传输；`GET /api/resumes` 新增 `?summary=1` 轻量摘要投影供 `HomePage.jsx:17` 使用；`GET /api/campus/jobs/images`（`jobImages.js:141-145`）改用 `.select('-modelState').lean()`。
   - **健康检查连接复用**（`backend/src/campusServer.js:38-55, 86-100`）：复用单例懒连接 Redis 健康检查客户端（提供 `closeHealthRedis()` 优雅释放）并与 `checkDBHealth()` 并行探测，消除每 15 秒新建/断开 Redis 连接抖动。
   - **保存操作台账瘦身**（`backend/src/campus/materialSave.js:76-82`）：操作进入 `completed` 后裁剪 `frozen.document` 重复大文本快照（保留 `owner`、`receipt`、`create` 与 `result` 供幂等重放），并节流清理超过 7 天的终态（`completed`/`cancelled`）操作台账（不触碰墓碑集合）。

6. **R6 — 维护者极速排障结构化日志与 Gzip 自动压缩防爆盘**：
   - **低开销写入与 `.gz` 轮转压缩封顶**（`backend/src/utils/diagnostics.js:34-52`）：内存中维护活跃目录、自然日与文件字节计数以消除逐行双 `statSync`；超过单分片阈值（默认 `2 MiB`，`CAMPUS_LOG_SEGMENT_BYTES`）或跨日时原子切分并用 `node:zlib` 自动压缩为 `.jsonl.<stamp>.gz`（权限 `0o600`），自动迁移清理旧明文 `.1..3` 分片，并强制执行文件数上限（`CAMPUS_LOG_MAX_FILES`，默认 `10`）与日志目录总字节上限（`CAMPUS_LOG_MAX_BYTES`，默认 `20 MiB`）；导出 `flushDiagnostics()` 保证关停/异常零丢行。
   - **脱敏排障上下文增强**（`diagnostics.js:10-28, 67-86` & `globalErrorHandler.js:12`）：在严格白名单（零个人原文、零 Token/密钥）下，为失败请求与慢请求（`>= 1000ms`）自动记录 `code`、`stage`、`hint`（维护者排查动作枚举）、`errorClass`、`durationMs`、`rssMb`、`heapUsedMb`。
   - **维护者一键排障 CLI**：新增 `scripts/local/triage-logs.mjs`（`package.json` 脚本 `npm run logs:triage`），纯 Node 内置模块支持直接跨活跃 `.jsonl` 与压缩 `.gz` 按 `--request-id`、`--code`、`--errors` 秒级输出故障链路与修复提示。
   - **Docker 容器日志上限与压缩**：在 `deploy/career-sprout/compose.yml` 与 `compose.local.yml` 所有服务补齐 `logging: { driver: "json-file", options: { "max-size": "10m", "max-file": "5", "compress": "true" } }`。

7. **R7 — 全量验证、规范同步与 GitHub PR**：
   - 完成新增/回归测试并在 WSL Node 24 下通过前后端校园测试、lint、生产构建、API 内存/耗时实测对比、日志压缩实测及真实浏览器桌面/`390px` 验证；同步更新 `.trellis/spec/`，在专用分支提交后推送到 `fork` 并向 `zgyj4532/career-sprout` `main` 创建说明完整的 PR。

## Acceptance Criteria

- [x] **AC1（五智能体真实盲测）**：`agy:gemini`、`agy:claude-opus`、`omp:gpt`、`omp:deepseek`、`omp:grok` 5 个智能体均完成真实盲测，5 份原始报告与共识分级清单完整落盘于 `research/`。
- [x] **AC2（傻瓜化与防呆体验）**：全站学生界面消除内部算法/工程黑话，简历润色首屏减负，交流与面试结果页具备明确下一步直达入口；新手零说明即可顺畅走完核心链路。
- [x] **AC3（三段式白话报错）**：400/401/403/404/409/413/422/429/502/503 及超时/断网在所有路由下均呈现“白话原因 + 内容未丢失定心丸 + 具体下一步动作与求助编号”，无吞消息或晦涩术语。
- [x] **AC4（确认状态机顺滑且安全）**：已有 `>= 2` 份简历时导入确认可正常选择“另存为新简历”或“补充已有简历”；已写妥凭据的中断确认在读取时自动收敛为完成；既有 CAS、幂等与墓碑安全测试全部通过。
- [x] **AC5（API 内存与延迟降低）**：`GET /api/campus/imports` 消除 N+1 与 `blocks`/`modelState` 水合，首页简历查询走 `?summary=1` 轻量投影，`/api/health` 复用 Redis 连接；产出实测前后查询数、耗时与内存对比记录。
- [x] **AC6（日志压缩与极速排障）**：轮转自动生成 `.gz` 文件并严格受文件数与总字节上限约束；错误日志含脱敏 `code`/`stage`/`hint`/`rssMb`；`npm run logs:triage` 可跨 `.jsonl` 与 `.gz` 检索；Compose 文件具备 `compress: "true"` 与容量上限。
- [x] **AC7（工程门禁与 GitHub PR）**：前后端校园测试、lint、生产构建与真实浏览器双视口验证全部通过，已向 `zgyj4532/career-sprout` 的 `main` 分支创建详尽中文 PR。

## Out of Scope

- 自动 SSH 登录远端生产服务器执行线上容器重启或切流（仅在仓库与 PR 中交付代码与 `deploy/` 配置）。
- 向原上游仓库 `anurag3407/career-pilot` 发起 PR。
- 物理删除停用上游模块或更改 Clerk 线上实例的认证策略配置。
