# 技术设计：扫描版与混合型 PDF 简历导入识别

## 1. 架构与职责边界

在不改动现有三段式可恢复导入骨架（`上传落盘/记账 -> 子进程文档解析 -> 视觉 OCR 补齐 -> DeepSeek 结构化整理与逐字 grounding -> 冻结账本确认落库`）的前提下，将原本仅对 `png/jpeg/webp` 生效的第二阶段“百炼 `qwen3.5-ocr` 文字提取”扩展至 PDF 中的 `partial` 页面（涵盖 `NO_TEXT_LAYER` 与 `PDF_BODY_UNREAD`）：

```
POST /api/campus/imports (application/pdf, <=10MiB)
  │
  ├─ Stage 1: parseInChild(filePath, mode='pdf')  [192MiB worker + heavyWork lock]
  │    └─ parsePdf (pdf.js v1.10.100, DOM font disabled)
  │         ├─ 总页数 > 30  ──► throw PAGE_LIMIT (终态)
  │         ├─ 逐页 classifyPdfPage:
  │         │    ├─ 正文充足 ──► block.status = 'read' (+ 可选 PDF_IMAGE_UNVERIFIED)
  │         │    └─ 无文字层 / 仅少量页眉+图片 ──► block.status = 'partial' (NO_TEXT_LAYER / PDF_BODY_UNREAD)
  │         ├─ partial 页数 > 5 ──► throw SCANNED_PAGE_LIMIT (终态，零 OCR 消耗)
  │         └─ finish(..., { pages, needsVision: partialCount > 0 }) ──► ok: true, parseComplete: true
  │
  ├─ Stage 2: PDF Partial Pages Offline Render + Bailian OCR (仅当存在 block.status === 'partial')
  │    ├─ 2a. renderPdfPagesToImages(filePath, pendingPageNumbers) [heavyWork lock]
  │    │      ├─ Puppeteer 无头 Chromium/Chrome，setRequestInterception(true) 仅放行 https://pdf-local.invalid/*
  │    │      ├─ 本地加载 pdf.js + pdf.worker.js + cmaps/*.bcmap（离线零外联）
  │    │      ├─ 逐页计算受限 scale：width * height <= LIMITS.maxRenderedPagePixels (4,000,000)
  │    │      ├─ 白底 Canvas 渲染并导出 PNG dataUrl，经 imageHeaderFromBytes 校验
  │    │      └─ 立即关闭 Browser 并 releaseHeavyWork()（不占用 OCR 网络等待期的内存与锁）
  │    │
  │    └─ 2b. 逐页调用 ocrService.extractImageText({ imageDataUrl }) (DashScope qwen3.5-ocr)
  │           ├─ 若原 block.text 有少量页眉文字且未包含于 OCR 文本中，保留原页眉行 + OCR 正文
  │           ├─ 若单页 OCR 返回空白 (NO_TEXT_LAYER)：标记 status = 'unreadable'，不中断其他非空页
  │           ├─ 每完成一页立即 persistDraft({ blocks, issues }) 落盘 checkpoint
  │           └─ 全部 partial 页处理完毕后：
  │                ├─ 若整份 PDF 所有 block 均无可读文字 ──► throw NO_TEXT_LAYER (终态)
  │                ├─ 总文字长度 > LIMITS.textChars (20,000) ──► throw TEXT_TOO_LONG (终态)
  │                └─ 为每个 vision_unverified 页写入 VISION_UNVERIFIED issue，移除旧 NO_TEXT_LAYER / PDF_BODY_UNREAD
  │
  └─ Stage 3: runImportModels (deepseek-flash -> 最多一次 deepseek-v4-pro 校验兜底)
       └─ 保持纯文本 grounding 校验不变，输出 status = 'review'（因含 VISION_UNVERIFIED 需人工核对确认）
```

## 2. 模块变更与契约设计

### 2.1 `backend/src/campus/importLimits.js`
- 在 `LIMITS` 中新增两个常量：
  - `maxScannedPdfPages: 5`（单份 PDF 最多允许渲染 + OCR 5 页）
  - `maxRenderedPagePixels: 4_000_000`（单页离线渲染最大像素 4MP，约 1650×2339 A4 @ ~140–165 DPI，兼顾中文小字号清晰度与内存开销）
- 新增辅助校验函数 `noteScannedPdfPages(count)`：当 `count > LIMITS.maxScannedPdfPages` 时抛出 `limitError('SCANNED_PAGE_LIMIT')`。

### 2.2 `backend/src/campus/importDocument.js`
- `classifyPdfPage`：
  - 保留返回结构 `{ block, issues }` 及 `status: 'partial'`、`PDF_BODY_UNREAD`、`NO_TEXT_LAYER` 错误码不变（与既有单测和问题追踪契约完全兼容）。
  - 将 `NO_TEXT_LAYER` 的说明更新为 `'这一页没有直接可读的文字层，将尝试按扫描图片识别文字。'`（若最终 OCR 仍无文字则替换为未识别出文字提示）。
- `parsePdf`：
  - `previousBlocks` 复用条件从 `block.status === 'read'` 扩展为 `['read', 'vision_unverified'].includes(block.status)`，确保已识别块绝不被回退覆盖。
  - 遍历完所有页后统计 `partialCount = blocks.filter((b) => b.status === 'partial').length`：
    - 调用 `noteScannedPdfPages(partialCount)`（超 5 页抛 `SCANNED_PAGE_LIMIT`）。
    - 调用 `finish(blocks, issues, { pages: document.numPages, needsVision: partialCount > 0 })`。
    - 当 PDF 有 1–5 页 `partial` 页且暂无直接文字时，因 `needsVision === true`，`finish` 返回 `ok: true, needsVision: true, complete: false`，允许流水线平滑进入 Stage 2。

### 2.3 新增 `backend/src/campus/pdfPageRenderer.js`（并提取浏览器路径探测共享逻辑）
- **浏览器可执行文件探测** `resolveBrowserExecutable(env = process.env)`：
  - 依次检查 `env.PUPPETEER_EXECUTABLE_PATH`、`env.CHROMIUM_PATH`、Linux 标准路径（`/usr/bin/chromium`、`/usr/bin/chromium-browser`、`/usr/bin/google-chrome-stable`），以及 `win32` 平台下的本地 Chrome / Edge 标准安装路径（`PROGRAMFILES` / `PROGRAMFILES(X86)` / `LOCALAPPDATA` 下的 `chrome.exe` 与 `msedge.exe`）。
  - `pdfGenerator.js` 亦可复用此探测函数，消除 Windows 本地与 Linux 容器间的浏览器路径差异。
- **离线沙箱渲染** `renderPdfPagesToImages(filePath, pageNumbers, options)`：
  - 参数：`{ signal, timeoutMs = 45000, maxPixels = LIMITS.maxRenderedPagePixels }`。
  - 先读取并校验 `readBoundedFile(filePath)`（`<= 10MiB`），校验 `pageNumbers` 非空且数量 `<= LIMITS.maxScannedPdfPages`。
  - 调用 `tryAcquireHeavyWork()`；若繁忙立即返回 `{ busy: true }`。
  - 启动无头浏览器（`headless: true`, `--no-sandbox`, `--disable-setuid-sandbox`, `--disable-dev-shm-usage`）。
  - 打开空白页，启用 `page.setRequestInterception(true)`：
    - `https://pdf-local.invalid/index.html` → 返回极简空 HTML `<script src="https://pdf-local.invalid/pdf.js"></script>`
    - `https://pdf-local.invalid/pdf.js` → 返回本地 `pdf-parse/lib/pdf.js/v1.10.100/build/pdf.js`
    - `https://pdf-local.invalid/pdf.worker.js` → 返回本地 `pdf-parse/lib/pdf.js/v1.10.100/build/pdf.worker.js`
    - `https://pdf-local.invalid/cmaps/<file>.bcmap`（严格正则 `/^[A-Za-z0-9._-]+\.bcmap$/`）→ 返回本地 `pdf-parse/lib/pdf.js/v1.10.88/web/cmaps/<file>.bcmap`
    - **其他任何请求一律 `request.abort()`**（确保零外部网络访问、零本地任意文件读取）。
  - 通过 `page.evaluate` 将 PDF 字节（Base64 字符串，单次传输 `<=10MiB`）交由页面内 `PDFJS.getDocument({ data, cMapUrl: 'https://pdf-local.invalid/cmaps/', cMapPacked: true, isEvalSupported: false, disableFontFace: false })` 解析，按顺序渲染 `pageNumbers`：
    - 计算 `vp1 = pdfPage.getViewport(1)`，目标缩放 `baseScale = 2.0`，同时限制 `maxScale = Math.sqrt(maxPixels / Math.max(1, vp1.width * vp1.height))`，取 `scale = Math.max(0.5, Math.min(baseScale, maxScale))`，确保 `Math.floor(vp.width) * Math.floor(vp.height) <= maxPixels`。
    - 创建离屏 `<canvas>`，先填充纯白背景 `#ffffff`，调用 `pdfPage.render({ canvasContext, viewport }).promise`，导出 `canvas.toDataURL('image/png')`，随即 `canvas.width = 0; canvas.height = 0; pdfPage.cleanup()` 立即回收页面内位图内存。
  - 宿主机对每页返回的 `data:image/png;base64,...` 解码头部并调用 `imageHeaderFromBytes` 二次验证尺寸与像素上限。
  - `finally` 中必关 `browser.close()` 并执行 `releaseHeavyWork()`。
  - 异常统一映射为带安全 `code` 的错误（`PDF_RENDER_TIMEOUT`、`IMPORT_CANCELLED`、`PDF_RENDER_FAILED`），不向客户端泄露内部堆栈或路径。

### 2.4 `backend/src/campus/imports.js`（可注入 `renderPdfPages` / `ocr` 便于确定性集成测试）
- 将 `processDraft(draft, deps = {})` 设计为支持默认生产实现与单测依赖注入（`{ renderPdfPages, ocr, runModels }`），既不改变路由外部签名，又能让集成测试在不启动真实外部 API 时 100% 覆盖多页断点恢复与锁竞争逻辑。
- 终态错误集合 `TERMINAL_CODES` 增加 `'SCANNED_PAGE_LIMIT'`；保持 `'OCR_UNAVAILABLE'`、`'OCR_TIMEOUT'`、`'OCR_FAILED'`、`'PDF_RENDER_FAILED'`、`'PDF_RENDER_TIMEOUT'` 为**可恢复（`canContinue: true`）**。
- 当 `draft.kind === 'pdf'` 且存在 `block.status === 'partial'` 时：
  1. 更新阶段：`status: 'processing', phase: '正在渲染扫描页面'`。
  2. 调用 `renderPdfPages(draft.filePath, pendingPages)`；若返回 `{ busy: true }`，保存 `status: 'busy', phase: '文件已收好，稍后可继续识别', errorCode: 'IMPORT_BUSY'` 并提前返回。
  3. 更新阶段：`phase: '正在识别页面文字（第 X/Y 页）'`，逐页调用 `ocr({ imageDataUrl })`：
     - 合并策略 `mergePageOcrText(priorText, ocrText)`：若原 `PDF_BODY_UNREAD` 页有 `priorText`，逐行检查 `priorText` 中是否有非空行未包含在 `ocrText`（忽略空白差异）中；若有则前置保留，避免丢失矢量页眉，否则直接采用 `ocrText`。
     - 若单页 `ocr` 抛出 `NO_TEXT_LAYER`：将该页标为 `{ ...block, status: 'unreadable' }` 并落盘 checkpoint，继续后续页；其他错误（`OCR_TIMEOUT`、`OCR_FAILED`、`OCR_UNAVAILABLE`）直接外抛（此前已完成页已持久化，下次 `continue` 自动跳过）。
     - 若单页识别成功：更新该页 `{ ...block, text: mergedText, status: 'vision_unverified' }`，将该页旧的 `NO_TEXT_LAYER` / `PDF_BODY_UNREAD` issue 替换为 `VISION_UNVERIFIED`（`第 ${block.page} 页文字由图片识别读取，可能存在遗漏或错字；请对照原件确认姓名、日期和重要内容。`），立即 `persistDraft(draft, { blocks, issues })`。
  4. 循环结束后：
     - 检查全部 `blocks` 是否至少有一页含非空文字；若全空则抛 `limitError('NO_TEXT_LAYER')`（进入终态失败）。
     - 检查全部 `blocks` 总字数是否 `> LIMITS.textChars`（`20,000`）；超出抛 `limitError('TEXT_TOO_LONG')`。
- 新增 `failurePhase(code)` 辅助函数，在 `parseInChild` 失败或 `catch` 块中按 `errorCode` 写入精准、温和的中文 `phase` 说明。

### 2.5 前端更新（`ImportPanel.jsx`、`api.js`）
- `backend/src/campus/imports.js` 415 提示与 `frontend/src/campus/components/ImportPanel.jsx` 类型校验提示统一为：`'只接受 PDF（含扫描版）、DOCX、PNG、JPEG 或 WEBP。'`。
- `ImportPanel.jsx` 上传区说明更新为：`'支持文字型或扫描版 PDF（扫描识别最多 5 页）、DOCX 和图片。'`。
- `frontend/src/campus/api.js` 的 `RECOVERY_MESSAGES` 补充 `SCANNED_PAGE_LIMIT`、`OCR_UNAVAILABLE`、`OCR_TIMEOUT`、`OCR_FAILED`、`PDF_RENDER_FAILED`、`PDF_RENDER_TIMEOUT` 的中文恢复指引。

## 3. 兼容性、隐私与回滚考量

- **向后兼容**：纯文字 PDF（所有页 `status === 'read'`）完全不触发 `renderPdfPagesToImages` 或百炼 OCR，耗时、配额消耗与返回结构零变化；DOCX 与单张图片导入链路保持原行为不变。
- **隐私与安全**：PDF 原件仍在私有 `IMPORT_ROOT`（`0600` 权限），Chromium 渲染全程断网拦截（`request.abort()`），页面位图仅在内存中短暂存在并发往已配置的百炼 `qwen3.5-ocr` HTTPS 接口，不在磁盘遗留未记账的派生 PNG 临时文件，日志仅记录页数、耗时与安全错误码，绝不打印文本内容或 base64 数据。
- **回滚方案**：所有改动收敛在 `backend/src/campus/` 导入子模块与 `frontend/src/campus/` 导入提示，不涉及 MongoDB 集合迁移（`CampusImportDraft.blocks` / `issues` 原生即为无固定枚举锁死的文档数组），若需回滚可直接还原本次提交而不破坏既有草稿数据。
