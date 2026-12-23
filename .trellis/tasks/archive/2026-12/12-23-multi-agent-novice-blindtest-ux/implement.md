# Implementation Plan — 五智能体盲测与全栈傻瓜化防呆/降内存/日志压缩改造

## Ordered Execution Checklist

### Step 1: Git 分支隔离与本地真实运行基线
- [ ] 从当前干净 `main` 切出专用开发分支 `feat/novice-blindtest-ux-perf-logs`（并在 `task.json` 记录 `branch` 与 `base_branch: main`）。
- [ ] 在 WSL（`Ubuntu-24.04`，Node 24）启动或确认本地 MongoDB/Redis 与校园端前后端服务，采集优化前基线数据（核心 API 查询轮次/响应耗时/内存占用快照，以及全站核心页面与典型错误态真实渲染快照）。

### Step 2: 执行 5 智能体大一/大二学生盲测并沉淀共识报告
- [ ] 构造不含任何内部 PRD/规范提示的大一/大二学生盲测体验包（含真实页面 DOM 文案、交互路径与合成测试样本）。
- [ ] 并行调用已确认的 5 个本机跨家族智能体（`agy:gemini`、`agy:claude-opus`、`omp:gpt`、`omp:deepseek`、`omp:grok`），各自独立输出盲测痛点、困惑词句、卡壳步骤与傻瓜化改进建议。
- [ ] 将 5 份原始盲测输出保存为 `research/blindtest-raw-*.md`，并提炼共识修复清单至 `research/blindtest-synthesis.md`。

### Step 3: 后端诊断日志引擎重构、Gzip 自动压缩与维护者排障工具
- [ ] 重构 `backend/src/utils/diagnostics.js`：内存维护活跃文件大小与自然日消除逐行 `statSync`；实现轮转自动 `.gz` 压缩、旧明文分片迁移压缩、`CAMPUS_LOG_MAX_FILES` 与 `CAMPUS_LOG_MAX_BYTES` 双上限淘汰；补齐脱敏 `code`、`stage`、`hint`、`errorClass`、`rssMb`、`heapUsedMb` 与 `flushDiagnostics()`。
- [ ] 更新 `backend/src/middleware/globalErrorHandler.js` 与关键错误路径，确保错误分类阶段（`stage`）与维护者提示（`hint`）完整注入日志。
- [ ] 新增 `scripts/local/triage-logs.mjs` 并在根目录 `package.json` 注册 `logs:triage` 脚本，支持跨 `.jsonl` 与 `.gz` 快速检索 `requestId` 与错误汇总。
- [ ] 更新 `deploy/career-sprout/compose.yml` 与 `compose.local.yml`，为所有容器服务添加 `json-file` 日志 `max-size`、`max-file` 与 `compress: "true"` 防爆盘配置。

### Step 4: 后端 API 降内存、响应提速与确认状态机自愈重构
- [ ] 优化 `backend/src/campus/imports.js`：`GET /api/campus/imports` 使用 `.select('-blocks -modelState').lean()` + 并行 `countDocuments` + 批量 `CampusConfirmLedger` 查询，消除 N+1 与大字段水合。
- [ ] 优化 `backend/src/campus/importConfirm.js`：`previewConfirmation` 仅投影简历 `_id title`；新增 `createNew: true` 支持在已有简历时另存为独立新简历（保持同一 `draftId` 幂等不重复创建）。
- [ ] 优化 `backend/src/campus/discoveryConfirmation.js`：在 `confirmationView` 中对已落库 `confirmationReceipts` 且租约非活跃的台账自动幂等收敛为 `completed`。
- [ ] 优化 `backend/src/campus/growth.js`、`backend/src/routes/resume.js`（并行查询 + `?summary=1` 轻量摘要投影）、`backend/src/campus/jobImages.js`（列表 `.select('-modelState').lean()`）、`backend/src/campus/materialSave.js`（完成后裁剪冗余 `frozen.document` 大字段并节流清理 7 天前终态台账）及 `backend/src/campusServer.js`（复用 `/api/health` 单例 Redis 客户端并并行探测 DB/Redis）。

### Step 5: 前端三段式白话报错体系与盲测共识防呆体验修复
- [ ] 升级 `frontend/src/campus/api.js`、`frontend/src/campus/validation.js` 与 `frontend/src/campus/components/RequestError.jsx`：打通全路由安全中文错误映射，补齐全部错误码的「白话原因 + 内容未丢定心丸 + 下一步操作指引 + 一键复制求助编号」。
- [ ] 升级 `frontend/src/campus/components/ImportConfirm.jsx`：当存在已有简历时提供清晰的「补充到已有简历 / 另存为一份新简历」选择，消除按钮莫名置灰。
- [ ] 依据 `research/blindtest-synthesis.md` 落地全站大一/大二傻瓜化与懒鬼化改进（包括但不限于：`HomePage.jsx` 走 `?summary=1` 提速与清晰引导、`ResumePage.jsx` 润色模式首屏减负与术语白话化、`InterviewFeedback.jsx` / `HistoryPage.jsx` 评分说明白话化与技术权重折叠、`JobsPage.jsx` 字段黑话消除、`DiscoveryReport.jsx` / `InterviewFeedback.jsx` 完成后的下一步直达动作）。

### Step 6: 质量门禁、实测对比与 GitHub PR 创建
- [ ] 新增并更新前后端单元测试（覆盖日志 `.gz` 轮转压缩与容量上限裁剪、`logs:triage` 检索、导入 `createNew` 独立新建、确认状态机读取自愈、`GET /imports` 批量无 N+1、`?summary=1` 轻量投影、三段式白话报错卡及各页面交互回归）。
- [ ] 在 WSL Node 24 下串行执行质量门禁：
  - `npm run test:campus --prefix backend`
  - `npm run lint --prefix backend`
  - `npm test --prefix frontend -- src/campus --maxWorkers=1 --no-file-parallelism`
  - `npm run lint --prefix frontend`
  - `VITE_APP_PROFILE=campus-local NODE_OPTIONS=--max-old-space-size=384 npm run build --prefix frontend`
- [ ] 在真实浏览器（桌面 `1440px` 与移动 `390px` 视口）及本地 API 实测验证修改后页面、错误提示卡、API 延迟/内存表现与 `.gz` 日志压缩效果。
- [ ] 按 Trellis Phase 3.3 / 3.4 更新 `.trellis/spec/` 沉淀新增契约，提交代码，推送分支至 `fork`（`zgyj4532/career-sprout`）并使用 `gh pr create --repo zgyj4532/career-sprout --base main` 创建详尽中文 PR。

## Validation Commands

```bash
# Backend campus regression & lint
npm run test:campus --prefix backend
npm run lint --prefix backend

# Maintainer log triage CLI verification
npm run logs:triage -- --errors --limit 5

# Frontend campus regression, lint & production build (in WSL Node 24)
npm test --prefix frontend -- src/campus --maxWorkers=1 --no-file-parallelism
npm run lint --prefix frontend
VITE_APP_PROFILE=campus-local NODE_OPTIONS=--max-old-space-size=384 npm run build --prefix frontend
```

## Risky Files & Rollback Points

- `backend/src/campus/importConfirm.js` & `backend/src/campus/discoveryConfirmation.js`：涉及独立 MongoDB 下的 CAS 与幂等凭据，必须保留 `lastImportId`、`confirmationReceipts`、`CampusResumeTombstone` 全部防护断言，不可跳过 CAS 过滤条件。
- `backend/src/utils/diagnostics.js`：`NODE_ENV === 'test'` 默认不写公共 `logs/`，日志轮转与 `.gz` 压缩单测必须使用隔离临时 `CAMPUS_LOG_DIR` 并在 teardown 清理。
- `frontend/src/campus/pages/ResumePage.jsx`、`JobsPage.jsx`、`ProfilePage.jsx`：修改文案或默认折叠层级时，须核对 `useUnsavedWork` 导航守卫、`getByLabelText` / `getByRole` 无障碍标签以及移动端 `390px` 面板切换不受破坏。
