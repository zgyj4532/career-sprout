# 支持扫描版 PDF 简历导入识别并跟进 Issue #1

## Goal

补齐 `zgyj4532/career-sprout` Issue #1（`待办：简历导入、岗位截图识别与低操作成本面试流程`）中唯一尚未实现的产品代码功能——**扫描版与图片混合型 PDF 简历导入识别**。在不引入新依赖/新服务凭据、不突破 2C2G（后端容器 `768m` 内存上限）的前提下，通过受限离线 PDF 页面渲染 + 百炼 `qwen3.5-ocr` 两阶段识别 + DeepSeek 逐字对齐整理，让新手学生上传扫描版 PDF 或“含少量页眉/碎片文字 + 图片正文”的混合型 PDF 时，同样能完成“上传 → 自动识别整理 → 标注待核对项 → 一次确认持久化”的闭环，并如实同步 Issue #1 进展与验收边界。

## Background & Confirmed Facts

- `zgyj4532/career-sprout` 当前唯一 OPEN Issue 为 `#1`（最后更新 `2026-11-09`），原 7 项功能已完成 6 项，代码层面仅剩“扫描版 PDF 支持”未完成；其余 4 项（3–5 名新手试用、物理手机验收、生产业务闭环验收、原生确认框人工验收）属于外部真人/真机/线上正式账号验收边界。
- PR #9 已在 `backend/src/campus/ocrService.js` 接入无状态百炼 `qwen3.5-ocr`（复用 `DASHSCOPE_API_KEY` / `QWEN_API_KEY`），`backend/Dockerfile.campus` 已内置 `/usr/bin/chromium`、`fonts-noto-cjk`、`puppeteer`，`pdf-parse` 已内置离线 `pdf.js` 与 CJK CMap 资源；`sharp` 预编译二进制不支持 PDF 输入（`sharp.format.pdf.input.buffer === false`）。
- 现有 `backend/src/campus/importDocument.js`（`parsePdf` / `classifyPdfPage`）将无文字层页标为 `NO_TEXT_LAYER`、仅含页眉/少量文字且含图的页面标为 `PDF_BODY_UNREAD`（`status: 'partial'`），且当整份 PDF 无直接文字层时在解析阶段直接返回 `ok: false, code: 'NO_TEXT_LAYER'`，被 `backend/src/campus/imports.js` 列为终态不可恢复错误；前端 `frontend/src/campus/components/ImportPanel.jsx` 仍显示“支持文字型 PDF、DOCX 和图片。扫描 PDF 请改传原始图片。”。

## Requirements

- **R1 — 扫描与混合 PDF 页面判定及上限控制**
  - PDF 总页数上限保持 `LIMITS.maxPdfPages = 30`（超出返回终态 `PAGE_LIMIT`）。
  - 同时将 `NO_TEXT_LAYER`（纯无文字层页）与 `PDF_BODY_UNREAD`（仅含页眉/少量文字的图片正文页，即 `classifyPdfPage` 判定的 `status === 'partial'` 页）纳入离线渲染 + OCR 范围；已有充足正文的文字页（`status === 'read'`）直接保留原提取文字，不额外消耗 OCR 配额。
  - 单份 PDF 需要渲染 + OCR 的页面数上限设为 `LIMITS.maxScannedPdfPages = 5`；超过 5 页返回终态错误码 `SCANNED_PAGE_LIMIT` 及明确中文提示，原件仍保留供查看或主动丢弃，不发起无界渲染或模型调用。
- **R2 — 离线安全渲染与内存门禁**
  - 新增受限离线 PDF 页面渲染器（基于现有 `puppeteer` + 无头 Chromium/Chrome + 本地内置 `pdf.js` 与本地 `cmaps`），开启 `setRequestInterception(true)` 严格阻断一切外部网络请求，防止恶意 PDF 触发 SSRF 或外联泄露。
  - 单页渲染像素上限 `LIMITS.maxRenderedPagePixels = 4_000_000`（`<= 4MP`，白底铺底避免透明背景黑底化，导出图片经 `imageHeaderFromBytes` 校验）。
  - 渲染阶段必须获取 `tryAcquireHeavyWork()` 进程级单并发重任务锁；若锁正忙返回 `{ busy: true }`，草稿置为 `status: 'busy', errorCode: 'IMPORT_BUSY', canContinue: true`，原件不丢失；渲染完成后须在发起外部 OCR 网络请求前立即关闭浏览器并释放 `releaseHeavyWork()`，确保容器峰值内存可控且不长期阻塞 PDF 导出。
- **R3 — 逐页百炼 OCR、断点恢复与防幻觉核对契约**
  - 对需要 OCR 的 PDF 页面逐页调用 `extractImageText`（百炼 `qwen3.5-ocr`）：
    - 若原 `PDF_BODY_UNREAD` 页已有少量文字层片段且未出现在 OCR 结果中，安全保留该片段避免丢失页眉姓名/联系方式，总字数受 `LIMITS.textChars = 20000` 约束。
    - 每完成一页 OCR 立即持久化草稿 `blocks`（状态更新为 `vision_unverified`）与 `issues`；若中途因 `OCR_TIMEOUT` / `OCR_FAILED` / `OCR_UNAVAILABLE` 中断，草稿保持 `canContinue: true`，用户点击“继续读取”时仅渲染并识别剩余未完成页，已识别页不重复渲染、不重复计费。
    - 若多页 PDF 中个别页为空白/纯装饰页（OCR 返回 `NO_TEXT_LAYER`），而其他页已有可读文字，将该页标为 `status: 'unreadable'` 并保留核对提示，允许其余页面继续进入 DeepSeek 整理；仅当整份 PDF 所有页在 OCR 后均无可读文字时，置为终态 `NO_TEXT_LAYER`。
  - 凡经 OCR 识别出文字的 PDF 页面，必须清除该页旧的“未读取”阻塞问题并生成 `VISION_UNVERIFIED` 核对项（提示该页文字由图片识别读取，需对照原件确认姓名、日期和关键内容），禁止冒充 100% 确定无误的原生文字层。
- **R4 — 前端文案与错误恢复反馈同步**
  - 更新 `ImportPanel.jsx` 与 `imports.js` 中的上传类型说明：明确支持文字型与扫描版 PDF（扫描/图片页最多 5 页）、DOCX 及 PNG/JPEG/WEBP 图片。
  - 为 `SCANNED_PAGE_LIMIT`、`OCR_UNAVAILABLE`、`OCR_TIMEOUT`、`OCR_FAILED`、`PDF_RENDER_FAILED`、`NO_TEXT_LAYER` 等状态提供清晰、可操作的中文阶段说明与错误提示。
- **R5 — 真实文件验证与 Issue #1 进展准备**
  - 同时具备确定性单测/集成测试（覆盖纯扫描 PDF、混合页眉+图片 PDF、纯文字 PDF 不触发 OCR、>5 页扫描上限拦截、重任务锁繁忙恢复、第 2 页 OCR 失败后 `continue` 断点续跑、全空白扫描 PDF 终态处理）以及基于真实简历图片合成扫描 PDF 的端到端验证证据。
  - 整理 Issue #1 最新进度说明草稿（涵盖 PR #9–#11 及本次扫描版 PDF 闭环，如实保留 4 项外部真人/真机/线上正式账号验收边界）。

## Acceptance Criteria

- [x] 上传 1–5 页纯扫描版 PDF（无文字层，内容为简历图片）时，后端通过离线渲染 + 百炼 `qwen3.5-ocr` 提取文字并进入 DeepSeek 结构化整理，产出可编辑档案/简历草稿，对应页面状态为 `vision_unverified` 且附带 `VISION_UNVERIFIED` 核对项。
- [x] 上传“文字页 + 扫描页”或“页眉少量文字 + 正文整图（`PDF_BODY_UNREAD`）”的混合型 PDF 时，仅对 `partial` 页执行渲染与 OCR，原生 `read` 文字页原样保留不调 OCR，跨页内容完整合并整理。
- [x] 上传需 OCR 页数超过 5 页的 PDF 时，在发起渲染/OCR 前即拦截并返回终态 `SCANNED_PAGE_LIMIT`（`canContinue: false`），不消耗百炼 OCR 或 DeepSeek 配额。
- [x] 多页扫描 PDF 在第 N 页 OCR 超时或失败后，前 N-1 页已持久化为 `vision_unverified`；调用 `/api/campus/imports/:id/continue` 仅渲染并识别第 N 页起剩余页面，不重复调用前 N-1 页 OCR。
- [x] 离线 PDF 渲染期间外部网络请求 100% 被拦截（防 SSRF），单页像素不超过 `4,000,000`，且浏览器进程在 OCR 网络请求开始前已关闭并释放 `heavyWork` 锁。
- [x] `ImportPanel.jsx` 上传说明与后端错误提示已同步支持扫描版 PDF（最多 5 页扫描识别），前后端 lint、校园测试套件与 `384MiB` 堆上限前端构建全部通过。

## Out of Scope

- 旧版二进制 `.doc` 文件解析。
- 在容器内新增 Python / OpenCV / PaddleOCR / Tesseract 或 `poppler-utils` 等额外系统运行时，或新增第三方 API 凭据。
- 放宽单份 PDF >5 页扫描识别限制（长文档扫描 OCR 不属于简历场景）。
- 以自动化测试替代或勾选 Issue #1 中的 3–5 名新手学生试用、物理手机真机验收、线上正式账号生产闭环与原生确认框人工验收。
