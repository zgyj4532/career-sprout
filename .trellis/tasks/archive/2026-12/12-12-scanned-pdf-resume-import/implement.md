# 执行计划：扫描版与混合型 PDF 简历导入识别

## 1. 变更边界声明（`trellis-before-dev` Change Boundary）

- **最小行为差距**：当前 `parsePdf` 识别出 `NO_TEXT_LAYER` / `PDF_BODY_UNREAD`（`status: 'partial'`）后直接终止或遗留未读状态，未像图片导入一样接入百炼 `qwen3.5-ocr`；目标是在单份 PDF `<= 5` 个 `partial` 页、`<= 4MP`/页、断网离线渲染与单并发内存门禁下补齐页面渲染 + 逐页可恢复 OCR + `VISION_UNVERIFIED` 核对闭环。
- **行为归属位置**：
  - 上限定义：`backend/src/campus/importLimits.js`
  - PDF 页面分类与 `needsVision` 透传：`backend/src/campus/importDocument.js`
  - 离线 Chromium + PDF.js 页面位图渲染：`backend/src/campus/pdfPageRenderer.js`（新增）及 `backend/src/services/pdfGenerator.js`（共享浏览器路径探测）
  - 草稿编排、逐页 OCR checkpoint 与错误码阶段文案：`backend/src/campus/imports.js`
  - 前端上传提示与错误码恢复文案：`frontend/src/campus/components/ImportPanel.jsx`、`frontend/src/campus/api.js`
- **明确不做**：不改动 `importGrounding.js` 逐字对齐规则、不引入新 npm/apt 依赖、不改数据库 schema、不伪造外部真人/真机验收、不自动提交或强推分支。

## 2. 有序实施清单

1. **后端上限与 PDF 解析层扩展**
   - [x] 在 `backend/src/campus/importLimits.js` 增加 `maxScannedPdfPages: 5`、`maxRenderedPagePixels: 4_000_000` 与 `noteScannedPdfPages(count)`。
   - [x] 更新 `backend/src/campus/importDocument.js`：`parsePdf` 支持保留 `vision_unverified` 历史块，统计 `partial` 页数并通过 `noteScannedPdfPages` 拦截 `> 5` 页扫描件，将 `needsVision: partialCount > 0` 传入 `finish()`。
2. **离线安全 PDF 页面渲染器**
   - [x] 新建 `backend/src/campus/pdfPageRenderer.js`：实现 `resolveBrowserExecutable` 与 `renderPdfPagesToImages(filePath, pageNumbers, options)`（`tryAcquireHeavyWork` 门禁、`setRequestInterception(true)` 仅放行 `https://pdf-local.invalid/*` 本地 `pdf.js` / `pdf.worker.js` / `cmaps/*.bcmap`、白底 `<= 4MP` Canvas 渲染、`imageHeaderFromBytes` 校验、退出前必关浏览器并 `releaseHeavyWork`）。
   - [x] 在 `backend/src/services/pdfGenerator.js` 复用 `resolveBrowserExecutable`，保持既有导出行为不变。
3. **导入流水线逐页 OCR 与断点恢复**
   - [x] 更新 `backend/src/campus/imports.js`：
     - 将 `'SCANNED_PAGE_LIMIT'` 纳入终态错误码，新增 `failurePhase(code)` 生成明确的中文阶段提示。
     - 抽出可测试编排逻辑（支持可选依赖注入 `renderPdfPages` / `ocr` / `runModels`），对 `kind === 'pdf'` 的 `partial` 页先离线渲染后立即释放重任务锁，再逐页调用百炼 `qwen3.5-ocr` 并落盘 checkpoint，合并 `PDF_BODY_UNREAD` 既有页眉文字、处理单页空白 vs 全文空白、生成 `VISION_UNVERIFIED` 核对项。
     - 同步 415 `IMPORT_TYPE` 文案为 `'只接受 PDF（含扫描版）、DOCX、PNG、JPEG 或 WEBP。'`。
4. **前端导入文案与错误映射同步**
   - [x] 更新 `frontend/src/campus/components/ImportPanel.jsx` 上传提示与扩展名不匹配提示。
   - [x] 更新 `frontend/src/campus/api.js` 的 `RECOVERY_MESSAGES`，补充扫描页超限、渲染失败与 OCR 相关错误提示。
5. **自动化测试与真实扫描 PDF 端到端验证**
   - [x] 在 `backend/src/campus/__tests__/` 新增 `scannedPdfImport.test.js`（并纳入 `backend/package.json` 的 `test:campus`）：
     - 真实无头浏览器离线渲染合成扫描 PDF（验证像素上限、白底 PNG 头部合法、外部 URL 请求被 100% 阻断、重任务锁释放）。
     - 纯扫描 PDF（1–2 页）、混合文字+扫描 PDF、`PDF_BODY_UNREAD` 页眉保留、`> 5` 页 `SCANNED_PAGE_LIMIT` 拦截、重任务锁繁忙 `busy` 恢复、第 2 页 OCR 超时后 `continue` 仅重试第 2 页不重复计费、全空白 PDF 终态 `NO_TEXT_LAYER`。
   - [x] 在 `frontend/src/campus/components/__tests__/ImportPanel.test.jsx` 补充扫描版 PDF 支持提示与扫描超限/待核对展示断言。
   - [x] 使用 `data/Resume/pic/` 真实简历截图通过 `pdfkit` 生成纯图像扫描 PDF 与混合页眉+图像 PDF，调用本地真实配置的百炼 `qwen3.5-ocr` + DeepSeek 完成端到端实测，将脱敏验证记录写入 `.trellis/tasks/12-12-scanned-pdf-resume-import/research/verification.md`（测后清理临时文件）。

## 3. 验证命令与门禁

```powershell
# 1. 后端校园全套单测与集成测试（串行）
npm run test:campus --prefix backend

# 2. 后端 ESLint
npm run lint --prefix backend

# 3. 前端校园全套单测（串行）
npm test --prefix frontend -- src/campus --maxWorkers=1 --no-file-parallelism

# 4. 前端 ESLint
npm run lint --prefix frontend

# 5. 前端 384MiB 堆上限校园生产构建
$env:VITE_APP_PROFILE="campus-local"; $env:NODE_OPTIONS="--max-old-space-size=384"; npm run build --prefix frontend
```

## 4. 风险点与回滚锚点

- **风险 1：Windows 与 Linux 容器路径或字体差异** — 离线渲染通过内置 `cmaps/*.bcmap` 支持 CJK CID 字体，扫描件本身为栅格位图不依赖系统字体；渲染测试在当前环境真实跑通 Puppeteer。
- **风险 2：Mongoose Proxy 数组跨 `structuredClone` / `toObject` 边界** — 严格遵循 `verification.md` 规范，读取 `draft.toObject().blocks` 快照后再更新持久化。
- **回滚点**：所有产品代码修改均在新建分支 `feat/scanned-pdf-resume-import` 上未提交状态推进，任何一步回归异常可精确回退对应文件，不影响用户已有的 3 个未提交文档改动。
