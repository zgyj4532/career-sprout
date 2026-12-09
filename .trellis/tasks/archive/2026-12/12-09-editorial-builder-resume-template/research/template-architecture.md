# CareerSprout 简历模板架构调研

## 1. 双前端运行模式事实 (`frontend/vite.config.js`)

- **校园版（当前主力本地/部署模式，`VITE_APP_PROFILE=campus-local`，对应 `npm run dev:local` 与校园构建）**：
  - 入口映射到 `frontend/src/campus/CampusApp.jsx`，样式映射到 `frontend/src/campus/base.css`（不启用 Tailwind 与 PWA 插件）。
  - 简历工作区位于 `/resume`（`frontend/src/campus/pages/ResumePage.jsx`），当前包含 3 个顶层视图：`edit`（编辑简历）、`import`（导入简历）、`versions`（已保存版本），以及移动端叶节点 `materials` / `review`。
  - 当前校园版存储结构为 `Resume` 模型的 `title`、`jobRole`、`originalText`（纯文本 / Markdown 段落），**尚未提供任何可视化简历模板范例展示、模板切换或排版预览能力**。
- **完整版 / 上游模板画廊（非 `campus-local` 模式）**：
  - 入口映射到 `frontend/src/fullAppEntry.jsx` -> `frontend/src/App.jsx`。
  - `/resume-templates`（`frontend/src/pages/ResumeTemplates.jsx`）通过 `frontend/src/data/resumeTemplates.js` 注册约 60 套模板，按 `id` 懒加载 `frontend/src/components/resume/templates/<TemplateId>/index.jsx`，消费 `ResumeContext.jsx` 归一化后的结构化字段（`personal`、`experience`、`education`、`projects`、`skills`、`certifications`）。
  - 在 `campus-local` 模式下，该路由与组件树不会挂载。

## 2. 后端 PDF 导出与安全边界 (`backend/src/services/pdfGenerator.js` & `resumePdfExport.js`)

- `GET /api/resumes/:resumeId/download` 调用 `generateResumePDF(textContent)` -> `generatePDF(markdownText)`。
- `sanitizeResumeHtml()`（`pdfGenerator.js:19-27`）出于安全防注入设计，**会剥离全部 `<style>`、`<img>`、`<svg>` 标签以及所有 HTML 元素上的全部属性（包括 `class` 与 `style`）**，随后套用固定单一样式表渲染纯 Markdown。
- 同时校园版遵循 **2C2G（后端容器 `768m` 内存硬限制）** 与单实例 `heavyWorkBusy` 互斥锁（`pdfGenerator.js:9-16`）。若在前端浏览器侧完成高密度模板预览与 `@media print` 导出（或独立打印视图），可零后端内存增量实现像素级单页 A4 导出；若改造后端 Puppeteer 多模板导出，则需额外设计受信任服务端模板渲染通道以绕开用户输入 HTML 属性剥离逻辑。

## 3. 已验证的高密度 Editorial Builder 简历原型 (`resume-zgyj4532.html`)

- 画布基准：`960px × 1357px`（严格 `1 : 1.4142` A4 纵横比），全部字号 `>= 12px`（规避中文 Chrome 12px 最小字号强制放大导致的折行撑页），`@media print` 下通过 `zoom: 0.8267` 精确映射为单页 A4（Chromium `page.pdf({ format: 'A4' })` 实测 `PDF_PAGES = 1`）。
- 六层视觉与文字架构：
  1. 顶栏三栏复合名片（头像/首字母徽章 + 姓名与胶囊标签/三段式定位/联系元数据 + 右侧矢量二维码作品集卡）
  2. 浅灰底高密度定位摘要框
  3. 四宫格量化战绩指标条（蓝/青/琥珀/深色语义高亮）
  4. 中英双语左竖线分栏标题
  5. 单行条目头（`项目名 | 技术定义` + 三色语义胶囊 + 右对齐等宽日期）+ `· 四字加粗锚点：` + 行内 `<code>` 标签正文
  6. 底部方法论总括 + 虚线分隔 `2×2` 核心技术栈矩阵
