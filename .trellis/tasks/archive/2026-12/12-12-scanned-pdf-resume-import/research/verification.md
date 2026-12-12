# 扫描版 PDF 简历导入识别 — 验证证据记录（2026-12-12）

## 1. 环境与基线

- **分支**：`feat/scanned-pdf-resume-import`（基于 `4cbe3b9c` 创建，保留工作区原有未提交修改）
- **Trellis 任务**：`.trellis/tasks/12-12-scanned-pdf-resume-import`
- **运行时**：Windows 宿主机 Node.js + Chrome 无头渲染 + WSL Ubuntu（Node 24 / Linux `node_modules` 前端测试与构建）

## 2. 执行命令与分项结果

| 检查项 | 执行命令 | 退出码 | 结果与证据摘要 |
|---|---|---:|---|
| 后端扫描版 PDF 专项单测/集成测试 | `node --test backend/src/campus/__tests__/scannedPdfImport.test.js` | `0` | **4/4 PASS**（5.58s）：1–5 页扫描 PDF `needsVision` 标记、`>5` 页 `SCANNED_PAGE_LIMIT` 拦截、真实无头浏览器离线 `<=1.2MP` 白底渲染与 `heavyWork` 单并发锁获取/释放、3 页混合 PDF（文字页 + 页眉图片页 + 纯扫描页）第 2 页落盘后第 3 页超时再 `continue` 仅续跑第 3 页且零重复 OCR 计费、全空白扫描 PDF 终态 `NO_TEXT_LAYER` |
| 后端 ESLint | `node backend/node_modules/eslint/bin/eslint.js backend/src/campus/importLimits.js backend/src/campus/importDocument.js backend/src/campus/pdfPageRenderer.js backend/src/campus/imports.js backend/src/services/pdfGenerator.js backend/src/campus/__tests__/scannedPdfImport.test.js` | `0` | **0 errors, 0 warnings** |
| 后端校园全套回归（隔离 `.env` Redis/旁路） | `REDIS_URL="" node --test --test-concurrency=1 ... (19 个套件)` | `1`（既有 1 项） | **131/132 PASS**（39.48s）；导入、提取、渲染、持久化、生命周期、DeepSeek/OCR、简历安全、新手恢复全绿。唯一 1 项失败为 PR #8 既有的 `campusIsolation.test.js:193`（与 `localDevIdentity.test.js` 的 PR #8 新契约“开发回环即使配置 Clerk key 仍使用本地身份”历史断言未对齐，非本次改动引入，按规范如实分别记录、不跨范围静默删改） |
| 前端导入与编辑安全回归（WSL） | `wsl bash -lc "cd /mnt/e/github/career-sprout && npm test --prefix frontend -- src/campus/components/__tests__/ImportPanel.test.jsx src/campus/pages/__tests__/ImportEditSafety.test.jsx --maxWorkers=1 --no-file-parallelism"` | `0` | **2/2 文件、23/23 用例 PASS**（含扫描 PDF 文案、扫描页 `扫描识别文字，请核对原件` 与单图 `图片识别文字，请核对原图` 区分、`VISION_UNVERIFIED` 勾选核对或显式跳过保存） |
| 前端 ESLint（WSL & Windows） | `npm run lint --prefix frontend` | `0` | **0 errors, 0 warnings** |
| 前端 384MiB 堆上限校园生产构建（WSL） | `VITE_APP_PROFILE=campus-local NODE_OPTIONS=--max-old-space-size=384 npm run build --prefix frontend` | `0` | **PASS**（15.04s，581 modules，最大分包 `480.36 kB` < `500 kB` 阈值，无构建告警） |
| 生产构建实际 Chromium 双视口（1440px / 390px）表面检查 | 无头 Chromium 加载 `frontend/dist` 访问 `/resume?import=1`（含 390px 移动端入口点击） | `0` | **PASS**：`1440x900` 与 `390x844` 均 `hasScannedCopy: true`、`overflowX: false`、`pageErrors: []` |
| 真实扫描 PDF → 离线渲染 → 百炼 `qwen3.5-ocr` → DeepSeek → 确认入库全链路实测 | 合成零文字层 A4 扫描 PDF（`90,970` bytes，源自 `data/Resume/pic/` 简历截图）走完整 `/api/campus/imports` → `/confirm` → `DELETE` | `0` | **PASS**：HTTP `201`，离线渲染耗时 `761ms`（零外部网络请求），百炼 `qwen3.5-ocr` 耗时 `5,483ms` 提取 `673` 字，DeepSeek 结构化整理出 `1` 条教育、`1` 段经历、`9` 项技能，状态 `review` 携带 `VISION_UNVERIFIED`；确认保存 HTTP `200`（`saved: true`，简历正文 `687` 字），删除草稿 `discarded: true`，全程进程 RSS `186 MiB`（远低于 `768 MiB` 容器上限）；测试合成临时目录与内存库已完整清理，未记录任何个人敏感文本 |

## 3. 本次顺带发现并修复的底层缺陷

- **内置 `pdf.js v1.10.100` 对 Node `Buffer` 共享内存池偏移量的 `bad XRef entry` 缺陷**：
  - `importDocument.js` 原先直接将 `Buffer` 传入 `pdfjs.getDocument({ data: bytes })`。当 PDF 较小或来自 `Buffer.concat`（共享 slab 池导致 `byteOffset !== 0` 或 `byteLength !== buffer.byteLength`）时，`pdf.js v1.10.100` 直接读取底层 `ArrayBuffer` 头部导致 `FormatError: bad XRef entry`。
  - 已与 `pdfGenerator.js` 对齐，在 `parsePdf` 入口统一归一化为独立 `Uint8Array.from(bytes)`。
- **解析阶段失败时的暂存工作配额释放**：
  - `imports.js` 原先在 `!parseOk` 落盘 `status: 'failed'` 时未传 `{ processing: false }`，导致解析失败草稿仍占用 `IMPORT_WORK_BYTES` 处理期配额；现已改为 `{ processing: parseOk }`。

## 4. 保留的外部验收边界（对照 GitHub Issue #1）

- **扫描版 PDF 支持**：代码实现、离线渲染安全边界、百炼 `qwen3.5-ocr` + DeepSeek 真实调用与可恢复持久化已验证 **PASS**（待合并至 `main` 并按 `11-12-wsl-image-server-release` 流程发布至线上容器）。
- **3–5 名新手学生试用**：`BLOCKED_EXTERNAL`（需真人新手试用并记录真实反馈）。
- **物理手机验收**：`BLOCKED_EXTERNAL`（需物理手机在 HTTPS 域名实测）。
- **生产业务闭环验收**：`NOT_RUN`（当前线上 `crayzamb.cloud` 仍运行 `2ebd263b`，需先发布包含 PR #9–#11 及本分支的新镜像并用正式账号完成闭环验收）。
- **原生确认框与离开保护人工验收**：`NOT_RUN`（自动化回归已覆盖，人工点击原生确认框证据待补）。
