# 全站 25 视图 DOM 几何边距自检与「前端问题大全」隐患排查修复报告

## 1. 用户新指出的 3 处间距/标题骑线缺陷根因与修复

1. **「经历与想法」中标题（如 `经历 1`）骑线且向右偏移 8px（截图 1 红框）**：
   - **根因**：HTML `<fieldset>` 内的首个静态 `<legend>` 会被浏览器原生 `LayoutFieldset` 引擎向上拉出 padding 区骑在顶边框线上，且 `tone-core.css:6737` `:where(.tone-app legend)` 带有 `padding: 0 8px`，导致标题与下方 `名称` 左边缘错位 `8px`；此外 `名称 / 进展 / 类型` 三个元数据字段放在双列 `.campus-grid` 中导致 `类型` 孤立折行。
   - **修复**：在 `ProfilePage.jsx:330` 改用 `<article className="campus-panel campus-form" role="group" aria-labelledby="...">` + `<h3 className="profile-exp-heading">`（保留 100% 无障碍分组语义，彻底根除浏览器 `<fieldset>/<legend>` 顶边骑线怪癖）并将三项元数据升级为桌面端三列均衡布局 `.profile-exp-meta-grid`；同时对全站其余保留的 `<fieldset> > <legend>`（如 `JobsPage`、`TeacherCompressionReview`）统一重置 `float: left; width: 100%; padding: 0 0 12px;` + `clear: both`，消除 `8px` 缩进。
2. **「简历导入与恢复」中 `导入简历 · 1 份记录` 按钮上/左 `0px` 贴边 & 「由谁帮助你荐才」卡片上/左 `0px` 贴边（截图 2、3）**：
   - **根因**：CSS `:is()` 权重膨胀陷阱！`.campus.css` 中原先的 `:is(.campus-card, .campus-panel, .profile-section-card, .interview-prep-page .campus-fieldset) :is(.campus-panel, ...)` 因包含双类选择器 `.interview-prep-page .campus-fieldset`，导致整条规则权重升至 `0,3,0`，压过了 `.profile-section-card > section.campus-panel`（`0,2,1`）的 `background: transparent`，却未设置 `padding`，导致后者残留的 `padding: 0` 与前者注入的浅绿底色叠加出「浅绿底色 + `0px` 四周内边距」的贴边色块。
   - **修复**：将嵌套微底色降权为 `:where(...)` 并显式保证所有嵌套子面板自带 `padding: 18px 20px`，同时将 `.campus .profile-section-card > section.campus-panel`（`0,3,1`）明确重置为透明无内框容器，由外层 `.profile-section-card`（`padding: 22px 24px`）统一提供充裕纯白书页留白。

---

## 2. 按「前端问题大全」（`web-design-guidelines` + `ui-ux-pro-max`）主动排查并修复的潜在问题

1. **`frontend/index.html` 阻塞首屏渲染的废弃境外外链脚本与字体（高危性能/可用性隐患）**：
   - **发现**：`<head>` 中仍残留已物理删除的支付模块遗留同步脚本 `<script src="https://checkout.razorpay.com/v1/checkout.js"></script>` 以及远程 Google Fonts `Inter` 样式表；在国内校园网或无代理环境下会导致首屏 HTML 解析阻塞 15–30 秒超时，并向第三方泄露访问来源。
   - **修复**：彻底移除上述两处无用外链，实现 100% 本地零外链瞬时首屏加载。
2. **全站裸 `<details>` 样式未统一与二层嵌套折叠块底色撞色**：
   - **发现**：`ImportPanel`、`ImportConfirm`、`JobImageImport`、`SharingControls`、`HistoryPage`、`ResumePage`（版本管理）、`DiscoveryReport`、`InterviewFeedback`、`TeacherPage`、`TeacherCompressionReview` 共 10 个组件中存在未加 `.campus-tool` 的裸 `<details>`，回退到了 `tone-core.css` 默认黑三角与零子项间距；且二层嵌套（如「经历卡」内的「精简稿」折叠块）与父容器同为 `--subtle` 浅绿底导致边界模糊。
   - **修复**：将全站所有 `.campus details` 纳入统一的青松箭头、圆角内边距与展开子项间距体系；对版本/历史行内紧凑 `<details>`（「管理」「管理记录」）单独设定紧凑胶囊内边距与按钮组间隙；二层嵌套 `<details>` 自动回切半透明纸白底色（`rgba(255,255,255,0.82)` + 细描边）。
3. **相邻按钮无间距、空列表/空状态占位与网格孤行问题**：
   - `SectionPolish.jsx`：「整理这段 / 取消整理」与「确认事实 / 保留原文」补齐 `.campus-actions` 弹性间距，空 `changes`/`questions` 不再渲染空 `<ul>` 死间距。
   - `SharingControls.jsx`：无已授权教师时不再渲染空 `<ul>`；有授权记录时以 `.sharing-grant-item` 左右对齐展示教师名与「撤回授权」按钮。
   - `ClassMembership.jsx`（`.invite-code-group`）：桌面端改为 `minmax(0, 1fr) auto` 底边对齐单行布局，邀请码输入框与「查看邀请」按钮不再脱节。
   - `VoiceInput.jsx` / 全局：`p[role="status"]:empty { display: none }`，消除空闲态空白状态段造成的双倍行距。
   - `GapView.jsx`：三项技能差距卡片由双列（2+1 孤行）改为自适应三列均衡网格 `.gap-view-grid`。
   - `HistoryPage.jsx`、`TeacherClasses.jsx`、`TeacherCompressionReview.jsx`：补齐顶层 `.campus-form` 垂直节奏与相邻操作按钮 `.campus-actions` 容器。
   - `InterviewPage.css`（移动端 `390px`）：修复 `.interview-prep-page .campus-fieldset` 缺少 `padding-block` 导致首行紧贴卡片顶边（仅 `1px`）的问题。
4. **档案底部保存栏防遮挡体验优化（`campus.css` `.profile-save-bar`）**：
   - 未产生未保存修改（`!dirty`）时采用 `position: static` 自然收尾，不遮挡长页面底部的「移除这段经历 / 添加经历」按钮；一旦产生未保存修改（`.is-dirty`）则平滑激活 `position: sticky; bottom: 16px` 浮动提醒保存。
5. **触控、弹窗滚动隔离与标题折行平衡**：
   - 全局交互控件启用 `touch-action: manipulation` 消除移动端双击延迟；弹窗遮罩启用 `overscroll-behavior: contain` 防止背景穿透滚动；标题启用 `text-wrap: balance`（严格排除 `:not(.eb-sheet *)`）。

---

## 3. 真实 Chrome 浏览器 25 视图 DOM 几何与无障碍自动化自检结果

通过 Puppeteer 驱动本机真实 Chrome 浏览器，遍历桌面端（`1400×900`，17 个路由/分栏/展开态/弹窗态）与移动端（`390×844`，8 个核心工作台与分栏态）共 **25 个实时 DOM 状态**，自动测量所有有色/有框容器与其内部标题、标签、输入框、按钮的四周边距、标题左对齐偏差、相邻按钮间距、横向溢出、最小字号（`>= 12px`）、控件无障碍名称以及 `.eb-sheet` A4 简历纸面隔离：

- **运行时错误 / 控制台报错（`errors`）**：`0`
- **几何贴边、对齐偏移、按钮碰撞、横向溢出、小字号或无障碍违规（`findingsCount`）**：**`0`**
