# 校园端前端 4 处组件缺陷根因与全站视觉设计审计

## 1. 用户截图指出的 4 处具体问题根因定位（`file:line` 实证）

### 问题 1：档案页底部按钮区下方空荡、白底截断突兀（截图 1）
- **定位**：
  - `frontend/src/campus/pages/ProfilePage.jsx:276`：`<form ref={editor} className="campus-form" noValidate onSubmit={submit}><fieldset disabled={busy} className="campus-form campus-fieldset">`
  - `frontend/src/campus/pages/ProfilePage.jsx:352-356`：`.profile-save-group`（含 `一次保存所有栏目的修改。`、`保存档案与成长材料`、`放弃本次档案编辑`）位于 `<fieldset>` 最底部、所有 `.profile-section-card` 卡片外部。
  - `frontend/src/campus/styles/tone-core.css:6727-6734`：`:where(.tone-app fieldset)` 默认赋予 `background-color: var(--tone-bg-surface)`（纯白 `#ffffff`）与 `border-radius: 16px`。
  - `frontend/src/campus/campus.css:1779`：`.campus-fieldset { border: 0; padding: 0; margin: 0; min-width: 0; }` **漏写了 `background: transparent; border-radius: 0;`**；同时 `campus.css:2248` 将 `.profile-save-group` 设为 `display: contents`。
- **视觉恶果**：整个 `<fieldset>` 变成了一块 `padding: 0` 的纯白底板，紧贴在最底部按钮下沿戛然而止，而其下方又是 `.campus-main`（`campus.css:171, 1615`）的 `padding-bottom: 72px` 暖灰画布（`#f7f7f5`），形成“白底零边距截断 + 下方大片灰底留白 + 裸露无容器的保存按钮”的割裂观感。

### 问题 2：录入岗位页「岗位资料」零间隙贴边、标题骑线（截图 2）
- **定位**：
  - `frontend/src/campus/pages/JobsPage.jsx:437`：`<fieldset disabled={!canEdit || busy || Boolean(parkedSave)} className="campus-form campus-fieldset"><legend hidden={Boolean(leaf)}>岗位资料</legend>`
  - `frontend/src/campus/styles/tone-core.css:6727-6741` vs `frontend/src/campus/campus.css:1779-1780`。
- **视觉恶果**：同样由于 `:where(.tone-app fieldset)` 注入了 `#ffffff` 白色背景，而 `.campus-fieldset` 清除了 `padding: 0` 与 `border: 0`，导致：
  1. `<legend>岗位资料</legend>` 卡在白色色块左上角边缘；
  2. `企业`、`岗位`、`岗位描述`、`来源说明`、`录入身份`、`时间与技能要求`、`发布状态` 所有输入框及底部 100% 宽度的纯黑 `保存岗位` 按钮**左右与底部 `0px` 死贴白色卡片边缘**，完全丧失卡片内边距与呼吸感。

### 问题 3：岗位截图导入（及简历导入）的「选择文件」按钮为浏览器原生灰框，与网页风格不一致（截图 3）
- **定位**：
  - `frontend/src/campus/components/JobImageImport.jsx:84`：`<label>添加岗位截图<input type="file" multiple accept="image/png,image/jpeg,image/webp" ... /></label>`
  - 同类组件：`frontend/src/campus/components/ImportPanel.jsx:127`：`<label>上传已有简历<input type="file" accept=".pdf,.docx,image/png,image/jpeg,image/webp" ... /></label>`
  - `frontend/src/campus/campus.css:235`：`.campus input:not([type="checkbox"]):not([type="radio"])` 命中了 `input[type="file"]`，给外层套上了普通单行文本框边框，但全站未定制 `::file-selector-button` 或统一上传触发区（Dropzone + 风格化按钮）。
- **视觉恶果**：在圆角卡片内部出现了 Windows / Chromium 默认的旧式灰色立体按钮 `[选择文件] 未选择文件`，与整站现代 UI 严重脱节。

### 问题 4：「没简历也可以给我讲讲你感兴趣的事」独占整页显得空洞臃肿（截图 4）
- **定位**：
  - `frontend/src/campus/pages/HomePage.jsx:44`：`<Link className="campus-interest-entry" to="/discovery">没简历也可以给我讲讲你感兴趣的事</Link>`
  - `frontend/src/campus/pages/DiscoveryPage.jsx:1-26`：仅含标题、两句说明、一个被 `.campus-form`（`display: grid`）撑成近 `900px` 满宽巨型黑条的 `开始聊聊` 按钮，以及两个无样式的蓝色/默认下划线裸链接（`查看或继续已有交流`、`准备正式面试`）。
- **视觉恶果**：原本只是一个轻量级的引导启动确认动作（点击即调 `POST /api/interview/discovery/start` 进入 `/interview/session/:id`），却跳出首页进入一个大而空的独立工作台页面，信息密度失衡且操作路径冗长。改为**轻量级居中弹出小窗（Modal Dialog）**（同时保留直接访问 `/discovery` 深链时的弹窗/兼容承载与完整键盘焦点环/ESC 关闭能力）更紧凑自然。

### 问题 5：浏览器标签页图标残留上游蓝色火箭、左上角品牌嫩芽与网页插画 SVG 简陋割裂（新增截图 5、6）
- **定位**：
  - **标签页 Favicon**：`frontend/index.html:5` 仍引用上游旧版 `<link rel="icon" type="image/png" href="%BASE_URL%speed.png" />`（深蓝底发光火箭 PNG，体积高达 `1.42MB`），与「职芽 · CareerSprout」品牌完全不符。
  - **品牌嫩芽徽章**：`frontend/src/campus/art/Decor.jsx:1-9`（`SproutBrandMark`）仅由一根直竖线和两个对称简笔椭圆组成，塞在平涂纯绿方块（`campus.css:72-86` `.campus-brand-mark`）内，显得单薄生硬。
  - **全站导航与页头插画 SVG**：`Decor.jsx` 四大导航图标为单线框；`ProfileArt.jsx`（4 幅档案插画）与 `WorkspaceHeading.jsx`（岗位罗盘、缝线简历、面试麦克风 3 幅工作台插画）仍残留旧版复古黄纸主题的 `stroke="var(--warn)"` 橙褐色描边与杂乱碎线，与新版清透编辑室色调冲突。

---

## 2. 结合 `frontend-design` 与 `ui-ux-pro-max` 的全站视觉诊断

查阅本地 `frontend-design` 与 `ui-ux-pro-max` 技能规范并对照当前线上版本（`28a83514`）：

1. **为什么当前服务器上的界面显得生硬粗糙**：
   - **分层样式碰撞失控**：`tone-core.css` 的 `:where(.tone-app ...)` 基础元素样式与 `campus.css` 旧选择器发生多处半覆盖（如 `fieldset` 白底零内边距、`.campus-form` 网格把普通按钮拉伸为整行黑砖条、裸 `<a>` 链接垂直堆叠且带浏览器原生下划线）。
   - **主次按钮体量失衡**：多处主按钮（如 `保存岗位`、`开始聊聊`）被网格拉伸至 100% 容器宽度 + 纯黑 `#1a1a17` 实心块，压迫感极强，缺乏精致产品的按钮尺度与操作栏对齐秩序。
   - **缺乏校园成长产品的温度与识别度（`frontend-design` 原则）**：90% 冷灰白（`#f7f7f5` / `#ffffff`）配合大块纯黑按钮，使「职芽 · CareerSprout」更像冷峻的后台配置表，而非陪伴大学生梳理经历、打磨简历与练习面试的编辑室/成长工作台。
2. **`ui-ux-pro-max` 关键交互与无障碍准则映射**：
   - **Modal Dialog Focus**：弹窗打开时移入焦点、锁定 Tab 循环、支持 `Escape` 与遮罩关闭、关闭后焦点精确归还触发按钮；
   - **Forms & Save Bar**：长表单（如个人档案）采用结构化底部操作卡/吸底保存栏，清晰展示脏状态（「未保存修改」 vs 「已同步」），消除悬空感；
   - **Unified File UploadZone**：保留原生 `<input type="file">` 的键盘无障碍、拖拽与粘贴能力（测试 `getByLabelText('添加岗位截图')` / `getByLabelText('上传已有简历')` 100% 兼容），但视觉升级为统一的虚线/微底色拖拽上传区 + 网页同款主次按钮触发器；
   - **触控与对比度底线**：所有交互热区 `>= 44×44px`，正文对比度 `>= 4.5:1`，严格保护 `.eb-sheet` A4 简历导出纸面样式隔离与 `prefers-reduced-motion`。
