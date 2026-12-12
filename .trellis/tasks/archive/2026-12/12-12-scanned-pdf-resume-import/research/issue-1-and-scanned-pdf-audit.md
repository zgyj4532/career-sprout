# GitHub Issue #1 未完成项与扫描版 PDF 技术基线盘点

## 1. GitHub Issue 状态核查（`zgyj4532/career-sprout`）

- 仓库远端：
  - `fork`: `git@github.com:zgyj4532/career-sprout.git`（职芽主仓库，注意 `origin` 为上游 `anurag3407/career-pilot`，`gh` 命令必须显式带 `-R zgyj4532/career-sprout`）。
- Issue 列表：
  - `#6`（CLOSED）：`[部署] CareerSprout 生产环境上线与验收进展`
  - `#1`（OPEN）：`待办：简历导入、岗位截图识别与低操作成本面试流程`（最后更新 `2026-11-09`）
- 后续已合并 PR（Issue #1 正文尚未同步）：
  - `#8`（2026-11-12）：重构校园工作台布局，并让本地测试直接进入首页
  - `#9`（2026-11-24）：切换大模型至 DeepSeek、接入百炼云端 `qwen3.5-ocr` 并升级 7 场景简历润色
  - `#10`（2026-11-26）：重构职芽工作台与手机端交互
  - `#11`（2026-12-09）：新增高密度 Builder 单页 A4 技术简历模板并清理超 50% 废弃上游代码

## 2. Issue #1 剩余 5 项待办分类

| 待办项 | 性质 | 当前仓库与环境现状 |
|---|---|---|
| 1. 扫描版 PDF 支持 | **唯一剩余代码功能缺口** | 文字 PDF / DOCX / PNG / JPEG / WEBP 已支持；`backend/src/campus/ocrService.js` 已接入百炼 `qwen3.5-ocr`（零容器常驻内存增量），但 `importDocument.js` 遇到无文字层或图片正文的 PDF 页仍标记 `NO_TEXT_LAYER` / `PDF_BODY_UNREAD` 并把纯扫描 PDF 判为终态失败，前端 `ImportPanel.jsx` 仍提示“扫描 PDF 请改传原始图片”。 |
| 2. 3–5 名新手学生试用 | 外部真人验收（`BLOCKED_EXTERNAL`） | 需真实新手学生试用并记录真实反馈/耗时，规范明确禁止用自动化浏览器冒充。 |
| 3. 物理手机验收 | 外部真机验收（`BLOCKED_EXTERNAL`） | 需物理手机在 HTTPS 域名实测上传、粘贴、麦克风录音转写与恢复，视口模拟不可替代。 |
| 4. 生产业务闭环验收 | 线上正式账号闭环（部分可自动化前置 + 需线上发布与正式账号） | 当前 `docs/CAREER_SPROUT_DOCKER_DEPLOYMENT.md` 记录线上运行版本仍为 `2ebd263b`（2026-11-12），尚未部署 PR #9/#10/#11 及本次变更。 |
| 5. 原生确认框与离开保护人工验收 | 人工交互验收 | 已有自动化回归测试，完整浏览器原生对话框人工确认需真人点击核实。 |

## 3. 代码层扫描版 PDF 现状与约束分析

### 现有导入流水线（`backend/src/campus/`）
1. `imports.js`：
   - 接收 `application/pdf`（最大 `10 MiB`，`LIMITS.fileBytes`），落盘保存原件并由 `importQuotaBook` 记账。
   - 第一阶段 `parseInChild(draft.filePath, { mode: 'pdf' })` 在受限子进程（`--max-old-space-size=192`，受 `tryAcquireHeavyWork()` 进程级单并发门禁保护）运行 `importDocument.js -> parsePdf`。
   - `parsePdf` 使用 `pdf-parse/lib/pdf.js/v1.10.100/build/pdf.js` 逐页读取 `getTextContent` 与 `getOperatorList`：
     - `LIMITS.maxPdfPages = 30`。
     - `classifyPdfPage` 判定 `partial = !text || body.length === 0 || (hasImages && (body.length < 4 || text.length < 150))`：
       - 无文字：`status: 'partial'`, issue `NO_TEXT_LAYER`（“这一页没有可读取的文字层；扫描版 PDF 暂不支持。”）
       - 仅少量文字且含图：`status: 'partial'`, issue `PDF_BODY_UNREAD`（“这一页可能只读到了页眉或少量文字，图片正文未读取。”）
       - 正文充足但含图：`status: 'read'`, issue `PDF_IMAGE_UNVERIFIED`
     - 若整份 PDF 所有页均无文字，`finish()` 返回 `ok: false, code: 'NO_TEXT_LAYER'`，`imports.js` 将 `NO_TEXT_LAYER` 列入 `terminal` 错误码，不可 `continue`。
   - 第二阶段图片 OCR（目前仅 `['png', 'jpeg', 'webp'].includes(draft.kind)` 执行）：
     - 调用 `ocrService.js -> extractImageText({ imageDataUrl })`（DashScope 兼容接口 `qwen3.5-ocr`），把识别结果写入 `block.text`、状态设为 `vision_unverified`，并附加 `VISION_UNVERIFIED` 核对项。
   - 第三阶段 `runImportModels`：
     - 将 `blocks` 纯文本送入 `deepseek-flash`（校验失败最多一次 `deepseek-v4-pro`），与原文逐字对齐 grounding，输出可编辑档案与简历草稿。

### 容器与本地 PDF 页面渲染可行性核查
- `sharp`（`0.35.3`）：经实测 `sharp.format.pdf.input.buffer === false`，预编译 libvips 不含 PDF 解码器，不可直接渲染 PDF。
- `poppler-utils`（`pdftoppm`）：当前 Windows 本地与 `backend/Dockerfile.campus` 均未预装。
- **Puppeteer + 无头 Chromium + 离线内置 PDF.js Canvas 渲染（零新增 npm/apt 依赖）**：
  - 生产容器 `backend/Dockerfile.campus` 已安装 `chromium` + `fonts-noto-cjk`，`backend/package.json` 已依赖 `puppeteer` 与 `pdf-parse`（内置 `pdf.js v1.10.100` 构建产物）。
  - Windows 开发机已安装 Chrome / Edge（可自动探测可执行路径，与 `pdfGenerator.js` 一致）。
  - 在 `tryAcquireHeavyWork()` 单并发门禁内启动受限无头浏览器，开启 `setRequestInterception(true)` 阻断一切外部网络请求，仅在内存页面内加载本地 `pdf.js` 将需要 OCR 的 PDF 页面按受控缩放（例如 ~150–180 DPI、单页像素上限 `<= 4,000,000` ~ `6,000,000` px，远低于 `LIMITS.maxImagePixels = 40,000,000`）渲染至 `<canvas>` 导出 PNG/JPEG `dataUrl`，随后立即关闭页面/浏览器释放内存，再逐页调用百炼 `qwen3.5-ocr` 并每页持久化 checkpoint（失败后点“继续读取”可跳过已识别页，不重复计费）。
  - 满足 `768m` 容器内存红线、零外部网络泄露（PDF 渲染全程离线本地完成，仅渲染出的页面图像发往已批准的百炼 `qwen3.5-ocr`）、零新增依赖与凭据。
