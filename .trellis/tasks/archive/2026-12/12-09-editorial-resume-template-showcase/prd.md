# 校园版与画廊集成高密度 Builder 技术简历模板

## Ordering Prerequisite

- **前置顺序要求**：本子任务必须在子任务 1（`12-09-prune-unused-upstream-code`）完成无用代码清理并通过回归验证之后再执行 `task.py start` 与代码实施。

## Goal

在清理后的代码基线上，落地经过单页 A4 打印校准的「Editorial Builder（高密度全栈/开源工程师）」六层架构简历模板：为校园版 `/resume` 工作区提供「浏览完全脱敏标杆样板与六层句式拆解 → 一键套用 Markdown 写作骨架 → 当前简历实时渲染预览 → 浏览器隔离打印单页 A4 PDF」的完整体验，同时同步注册至保留的上游 `ResumeTemplates` 画廊。

## Requirements

- **R1（脱敏标杆样板与六层写作拆解）**：
  - 在 `ResumePage.jsx` 新增 `templates: '模板与范例'` 视图并在 `mobileWorkspaceViews.js` `resumeTabs` 注册。
  - 内置完全脱敏的大学生全栈 Builder 示范角色（`林知行 · linzhixing-dev`、`linzhixing@campus.edu.cn`、内置几何 SVG 头像与纯本地 ISO-18004 矢量 SVG 二维码），完整呈现六层架构（三栏名片、定位摘要框、四宫格指标条、中英双语左竖线分栏、单行条目头+三色胶囊+`` `code` ``行内标签、方法论+2×2 技术栈矩阵）及可折叠「六层高密度写作指南」。
- **R2（安全套用结构化写作骨架）**：
  - 点击「套用此模板写作骨架到编辑器」仅写入前端草稿（不自动请求保存接口）并切回 `编辑简历`；若当前已有非空标题或正文则弹窗确认，取消后草稿不变。
- **R3（当前简历诚实实时预览与响应式缩放）**：
  - 支持切换「预览我的当前简历」，安全解析 `**加粗**` 与 `` `code` ``（严禁 `dangerouslySetInnerHTML`），对 `material?.profile === null` 安全防御，普通段落稳健降级，未填指标/链接时诚实隐藏（绝不伪造 `0` 或假战绩）；`360px ~ 1440px` 等比缩放无横向溢出。
- **R4（同源隐藏 `<iframe>` 隔离打印单页 A4 PDF）**：
  - 采用 `960 × 1357` 逻辑画布（全字号 `>= 12px` 规避中文 Chrome 最小字号折行）+ `@page { size: A4 portrait; margin: 0 }` + `@media print { zoom: 0.8267 }` 隔离打印，不混入工作台导航，零后端 `768MB` 内存增量，超长时显式提示精简。
- **R5（保留的上游 `ResumeTemplates` 画廊同步注册）**：
  - 新增 `frontend/src/components/resume/templates/EditorialBuilder/index.jsx`，接入 `useResume()` 与 `<OrderedSections />`，注册至 `ORDER_AWARE_TEMPLATE_IDS` 与 `frontend/src/data/resumeTemplates.js`。

## Out of Scope

- 不改动后端 `pdfGenerator.js` 服务端导出、MongoDB `Resume` Schema 或教师端批量导出。
- 不将工作区根目录个人文件 `resume-zgyj4532.html` 提交至仓库。

## Acceptance Criteria

- [ ] **AC1**：`/resume` `模板与范例` 切换及移动端前进/后退保持未保存正文、补充材料 JD、AI 润色和离开拦截保护不丢失。
- [ ] **AC2**：默认标杆样板完整呈现六层架构与可扫码矢量二维码，源码与打包产物不含真实私人邮箱或私有甲方信息。
- [ ] **AC3**：空白草稿直接填入骨架并切回编辑页（无自动保存请求）；非空草稿二次确认，取消后原文不变。
- [ ] **AC4**：实时预览准确渲染结构化 Markdown 与普通文本，缺失指标不伪造零值。
- [ ] **AC5**：`360px / 390px / 768px / 1440px` 无横向溢出；标杆范例隔离打印输出 A4 PDF 页数严格等于 `1`。
- [ ] **AC6**：上游 `EditorialBuilder` 支持 `sectionOrder` 重排；校园 `384MiB` 构建不混入 `ResumeContext` / `dummy_resume.json`，单测与 ESLint 全部通过。
