# 重构校园端前端组件、品牌 SVG 与全站「职芽编辑室」视觉设计（本地预览审批后再部署）

## Goal

围绕「职芽 · CareerSprout」大学生职业成长定位，调用本地 `frontend-design` 与 `ui-ux-pro-max` 设计规范对校园端前端（`frontend/src/campus/` 及标签页图标 `frontend/index.html`）执行**方案 A：全站视觉体系焕新 + 品牌/网页 SVG 重绘 + 4 处核心问题组件重构**，彻底解决档案保存区悬空截断、岗位资料零间隙贴边、原生文件上传灰框割裂、兴趣交流整页臃肿、浏览器标签页残留旧火箭图标、左上角嫩芽徽章与页头 SVG 简陋割裂以及全站灰白冷硬的问题。所有代码仅在本地实现并通过真实浏览器多视口渲染展示给用户评审；**未经用户明确批准，严禁执行任何服务器上传、部署或远端推送**。

## Background & Confirmed Facts

- **构建边界**：当前生效前端为 `frontend/src/campus/`（`VITE_APP_PROFILE=campus-local`），采用 React 19 + 原生 CSS，构建期与停用上游完整版及 Tailwind/Radix 图严格隔离（`.trellis/spec/frontend/directory-structure.md`）。
- **已确认的 4 处组件缺陷与全站样式根因**（详见 `research/ui-defect-and-design-audit.md`）：
  1. **档案页保存按钮下方白底截断与悬空**（`ProfilePage.jsx:276, 352-356`、`styles/tone-core.css:6727`、`campus.css:1779, 2248`）：`:where(.tone-app fieldset)` 给 `.campus-fieldset` 注入了 `#ffffff` 背景而 `.campus-fieldset` 设 `padding: 0`，且 `.profile-save-group` 为 `display: contents` 缺少独立底栏容器，导致白底紧贴按钮下沿 `0px` 截断、下方暴露 `.campus-main` 的 `72px` 灰底留白。
  2. **岗位录入/编辑页「岗位资料」零间隙贴边**（`JobsPage.jsx:437`、`JobsPage.css:1-103`）：同一 `<fieldset>` 白底泄漏 + `padding: 0` 导致 `<legend>岗位资料</legend>` 骑在白框左上角，输入框与底部满宽纯黑 `保存岗位` 按钮 `0px` 死贴白框四边，且 `.campus-grid`（`campus.css:198`）自带 `margin-top: 20px` 破坏表单内部节奏。
  3. **文件上传按钮为浏览器默认旧式灰框**（`JobImageImport.jsx:84`「添加岗位截图」、`ImportPanel.jsx:127`「上传已有简历」、`campus.css:235`）：直接暴露未定制 `::file-selector-button` 的 `<input type="file">`，外层还被通用文本框规则套上单行输入框边框。
  4. **「没简历也可以给我讲讲你感兴趣的事」独占整页显得空洞臃肿**（`HomePage.jsx:44`、`HistoryPage.jsx:137`、`DiscoveryPage.jsx:1-26`）：仅两句引导语与一个启动动作却跳转至独立整页，且 `.campus-form`（`display: grid`）将 `开始聊聊` 拉伸成近 `900px` 满宽黑砖条，辅助链接为默认下划线裸文本。
  5. **浏览器标签页图标错位、品牌嫩芽与网页 SVG 简陋割裂**：`frontend/index.html:5` 仍使用上游遗留的 `1.42MB` 蓝色火箭 `speed.png` 作为标签页图标；`Decor.jsx:1-9` 的 `SproutBrandMark` 仅为三笔简陋火柴棍嫩芽；`Decor.jsx`、`ProfileArt.jsx` 与 `WorkspaceHeading.jsx` 中的导航与页头插画 SVG 线条零散且残留旧黄纸主题的 `var(--warn)` 橙褐描边。
  6. **全站共性视觉症结**：90% 冷灰白（`#f7f7f5`）配合多处被 `.campus-form` 网格意外撑满 100% 宽度的纯黑（`#1a1a17`）主按钮，呈现冷硬后台感，缺少校园成长产品的温润呼吸感与精致组件尺度。
- **关键测试与兼容锚点**：
  - `HomePage.test.jsx:16` 断言 `getByRole('link', { name: '没简历也可以给我讲讲你感兴趣的事' })` 具有 `href="/discovery"`；`CampusApp.test.jsx:82` 断言 `/discovery` 路由可渲染。
  - `JobImageImport.test.jsx:15`、`JobsPage.test.jsx:42`（含 `.toBeVisible()`）、`ImportPanel.test.jsx:57, 137-144`（含节点引用稳定性 `.toBe(input)`）、`ImportEditSafety.test.jsx:135` 依赖 `getByLabelText('添加岗位截图')` 与 `getByLabelText('上传已有简历')`。
  - `ProfilePage.test.jsx` 与 `JobsPage.test.jsx` 依赖现有按钮语义名（`保存档案与成长材料`、`放弃本次档案编辑`、`保存岗位` / `保存并继续` 等）与 `UnsavedWorkProvider` 原生 `window.confirm` 跨路径离开保护。
  - A4 简历导出预览纸面 `.eb-sheet`（`campus.css:47, 175-193`）必须保持 `color-scheme: light` 与排版隔离。

## Key Decisions

- **采纳方案 A（全站「职芽编辑室」视觉焕新 + 4 处组件重构）**：重塑校园端色彩令牌、标题/正文排版层次、卡片与表单按钮尺度比例，覆盖首页门户、了解自己、找个方向、做简历、练面试（含暗色沉浸练习间协调配色）、历史档案、登录认证与教师工作台。
- **本地优先、审批门禁**：重构后仅在本地运行测试、构建并启动真实浏览器预览，截取各核心页面及 4 处重构组件的高清实拍图供用户审批；未经用户明确授权，绝不执行任何服务器上传或远端发布。

## Requirements

1. **R1 — 全站「职芽编辑室（Botanical Editorial Studio）」视觉体系重构**：
   - 建立温润清透的校园编辑室色彩层次：雾青纸底（`#F4F6F2`）、纯白书页卡片（`#FFFFFF`）、浅芽微底（`#ECF0EA`）、松烟墨主文字（`#16211C`，对比度 `> 14:1`）、深林青松主操作色（`#176B52`，白字对比度 `>= 6.4:1`，告别沉重纯黑砖块）；暗色练习间（`.campus-practice`）同步升级为松夜暗色阶（`#101614` / `#17201C` / `#249B76`）。
   - 优化全站排版与按钮尺度：核心主标题采用克制的人文衬线/展示字阶增强编辑室辨识度，UI 控件与正文保持清晰现代中文无衬线；修复 `.campus-form` 网格默认拉伸行为，使按钮遵循内容自适应宽度与明确的主次操作栏布局，杜绝意外的 900px 满宽大色块。
   - 彻底清理 `tone-core.css` 与 `campus.css` 的层叠冲突（包括 `.campus-fieldset` 背景/圆角重置、`details` 折叠块边框冲突、裸链接样式失控），严格保留 `.eb-sheet` 简历纸面隔离与移动端 `white-space: normal` 防裁切规则。
2. **R2 — 个人档案页结构化底部保存栏（解决截图 1 · `ProfilePage.jsx`）**：
   - 将 `.profile-save-group` 重构为有独立卡片/浮层承载的底部保存操作栏（`.profile-save-bar`）：桌面端与长表单滚动时采用柔和吸底/卡片收尾设计，左侧清晰展示保存范围与脏状态提示（如未保存变更圆点提示），右侧规律排列「放弃本次档案编辑」与「保存档案与成长材料」，彻底消除按钮下方白底突兀截断与空洞留白。
3. **R3 — 录入/编辑岗位「岗位资料」标准卡片与间距重构（解决截图 2 · `JobsPage.jsx` & `JobsPage.css`）**：
   - 为岗位编辑器赋予标准卡片内边距（桌面 `24px–28px`，移动 `16px`）、清晰的分区标题（`岗位资料`）与分隔线、均衡的字段垂直/水平间隙，并将底部 `保存岗位` / `保存并继续` 收纳进对齐的表单操作栏；岗位列表区（`.jobs-board`）同步升级为层次分明的目录卡片。
4. **R4 — 全站统一风格的拖拽/点击文件上传区（解决截图 3 · `JobImageImport.jsx` & `ImportPanel.jsx`）**：
   - 将「添加岗位截图」与「上传已有简历」统一重构为 `.campus-upload-zone` 虚线微底上传卡片（含上传 SVG 图标、格式容量提示与网页同款圆角实心/描边 `::file-selector-button` 按钮），彻底告别浏览器旧式灰框；保持原生 `<input type="file">` 节点真实可见、引用稳定且标签语义不变。
5. **R5 —「没简历也可以给我讲讲你感兴趣的事」轻量弹出小窗（解决截图 4 · `DiscoveryModal.jsx`、`HomePage.jsx`、`DiscoveryPage.jsx`）**：
   - 新增无障碍弹窗组件 `DiscoveryModal`（最大宽度约 `480px`），承载引导文案、「开始聊聊」主按钮、错误提示及「查看或继续已有交流 / 准备正式面试」辅助入口。
   - 首页（及历史页空状态）入口保留 `<Link to="/discovery">` 语义与 `href`，普通左键点击时原位弹出小窗（不整页跳转），支持打开移入焦点、Tab 焦点锁定、`Escape` / 遮罩 / 关闭按钮收起并将焦点归还触发元素；直接通过 URL 访问 `/discovery` 时亦以同一紧凑弹窗/居中轻卡片呈现并支持一键返回首页。
6. **R6 — 浏览器标签页 SVG 图标、品牌嫩芽徽章与全站装饰/导航 SVG 体系重绘（解决截图 5、6）**：
   - **标签页 SVG Favicon**：新增 `frontend/public/favicon.svg` 并在 `frontend/index.html` 中替换为 `<link rel="icon" type="image/svg+xml" href="%BASE_URL%favicon.svg" />`（同步更新 `theme-color` 为 `#176B52`，磁盘保留 `speed.png` 防外部旧缓存 404），彻底替换旧版深蓝火箭图标。
   - **「职芽」品牌徽章重设计（`SproutBrandMark` + `.campus-brand-mark`）**：将原本朴素的三笔简笔芽升级为兼具「翻开书页弧线 + 破土舒展双叶新芽 + 柔和双色叶脉质感」的精致品牌徽章（配温润渐变深林青松底托与细微内高光边框），与侧栏「职芽 / 回首页」胶囊协调呼应。
   - **全站导航与页头插画 SVG 统一重绘（`Decor.jsx`、`ProfileArt.jsx`、`WorkspaceHeading.jsx`）**：将四大导航图标（学士帽、罗盘方向、手账简历、麦克风）升级为双层色调（松烟墨精细描边 + 浅青芽半透明面填充）编辑室风格图标；重绘并统一工作台与个人档案页头的装饰插画，清除残留的 `var(--warn)` 突兀橙褐线，统一到深林青松 × 雾青纸面的温润色调。
7. **R7 — 定制「职芽」日期日历组件与全站 `.campus-tool` 折叠面板/企业定向简历左右间距统一（本地预览追加反馈）**：
   - 新增 `CampusDatePicker` 组件替换 `ProfilePage`（「可实习时间」）与 `JobsPage`（「时间要求」）的原生 `<input type="date">`，消除 `yyyy/mm/日` 混排文字与操作系统原生蓝黑方框日历，统一为编辑室圆角浮层日历（支持视口边界自动上下翻转、`ESC` 关闭、「清除 / 今天」快捷操作及表单校验聚焦）。
   - 修复 `campus.css` 末尾 `.campus-tool { padding: 8px 0 }` 清零所有折叠块左右内边距的问题，统一可实习时间折叠块、「用声音补充经历」独立折叠卡（`24px` 水平内边距）与「企业定向简历」外层圆角卡片及内部折叠区的左右间距。
8. **R8 — 本地真实浏览器多视口预览截图交付与零服务器上传红线**：
   - 在本地启动重构后的前端并连接真实浏览器，对标签页 SVG 图标、新版嫩芽品牌徽章、首页及页头 SVG 插画、兴趣交流弹出小窗、个人档案底部保存栏、岗位录入卡片、岗位截图上传控件及 `390px` 移动端视口逐一实拍截图展示给用户审批。
   - 在用户审阅效果并明确发出上传许可前，严禁触碰远端服务器或推送远端分支。

## Acceptance Criteria

- [ ] **AC1（档案保存栏）**：`/profile` 各分栏底部保存区具备独立协调的底栏/卡片容器与内外间距，无白底零边距截断，桌面与 `390px` 移动端滚至底部视觉完整平衡。
- [ ] **AC2（岗位资料间隙）**：`/jd` 录入与编辑岗位视图中，「岗位资料」标题、双列/单列输入框、折叠区及底部「保存岗位」按钮四周内边距充裕（桌面 `>= 24px`、移动 `>= 16px`），零贴边或标题骑线。
- [ ] **AC3（文件上传控件）**：岗位截图导入与简历导入的文件选择控件均呈现网页统一风格的上传区与圆角按钮，拖拽、粘贴、键盘聚焦及 `getByLabelText(...).toBeVisible()` 全部正常。
- [ ] **AC4（兴趣交流小窗）**：首页点击「没简历也可以给我讲讲你感兴趣的事」原位弹出紧凑小窗（非满屏大页面），支持启动交流、`ESC`/关闭按钮退出且焦点归还触发器；直接访问 `/discovery` 深链同样紧凑可用，且 `HomePage.test.jsx` / `CampusApp.test.jsx` 全部通过。
- [ ] **AC5（品牌徽章、Favicon 与全站 SVG）**：浏览器标签页图标显示全新的「职芽」专属 SVG 图标（告别旧蓝色火箭）；顶栏/侧栏品牌嫩芽徽章、四大核心导航图标及工作台/档案页头插画全部呈现统一的「职芽编辑室」双层精致矢量风格。
- [ ] **AC6（全站视觉与无障碍底线）**：全站色彩、排版、卡片与按钮比例统一；正文对比度 `>= 4.5:1`，交互控件热区 `>= 44×44px`，支持 `prefers-reduced-motion`，且 `.eb-sheet` A4 简历预览样式零污染。
- [ ] **AC7（工程验证与部署红线）**：`npm test --prefix frontend -- src/campus --maxWorkers=1 --no-file-parallelism`、`npm run lint --prefix frontend` 与 `VITE_APP_PROFILE=campus-local` 生产构建全部通过；已向用户交付本地真实浏览器实拍效果截图，且远端服务器与远端 Git 零未授权上传。

## Out of Scope

- 未经用户审批通过前的任何远端服务器部署、Docker 镜像上传或 `git push`。
- 后端接口、数据库模型、AI 提示词或 Clerk 鉴权逻辑修改。
- 引入停用上游完整版应用的 Tailwind CSS 或外部重型 UI 组件库依赖。
