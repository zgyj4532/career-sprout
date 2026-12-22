# 技术与视觉架构设计：校园端「职芽编辑室」重构（方案 A）

## 1. 设计理念与 Token 体系（`frontend-design` × `ui-ux-pro-max` 双轮校准）

### 1.1 美学定位：职芽编辑室（Botanical Editorial Studio）
- **核心判断**：线上现版（`28a83514`）之所以显得冷硬粗糙，一是 `tone-core.css` 基础层与 `campus.css` 选择器碰撞导致 `fieldset` 白底零边距泄漏与 `.campus-form` 网格把按钮拉成 `900px` 纯黑长砖；二是大面积冷灰 `#f7f7f5` + 纯黑 `#1a1a17` 块体消解了校园成长产品的亲和力。
- **单一记忆点（Spend Boldness in One Place）**：仅在首页主口号、工作台主标题与弹窗标题使用温润的**中文人文衬线展示字栈**（`"Source Han Serif SC", "Noto Serif CJK SC", "Songti SC", serif`，`font-weight: 600`），配合**深林青松主操作色（`#176B52`）**与清透的**雾青纸面（`#F4F6F2`）**，其余表单与工作台控件保持克制利落的中文无衬线与高可读留白；杜绝 AI 模板常见的全大写英文眉标、强行拼接的 `01/02/03` 假编号或刺眼渐变。

### 1.2 核心色彩与表面令牌（覆盖 `tone-theme-forest.css` / `campus.css`）
| 语义令牌 | 白昼工作台（Light） | 沉浸练习间（`.campus-practice` Dark） | 用途与对比度校准 |
|---|---|---|---|
| `--paper` / `--tone-bg` | `#F4F6F2`（雾青纸底） | `#101614`（松夜暗底） | 页面画布，温和衬托纯白书页卡片 |
| `--sidebar-bg` | `#ECEFE9`（青灰侧栏） | `#141C19` | 侧边导航栏与分区底色 |
| `--card` / `--tone-bg-surface` | `#FFFFFF`（纯白书页） | `#17201C`（松墨卡片） | 一级卡片容器，配合柔和多层漫射阴影 |
| `--subtle` / `--tone-bg-subtle` | `#EEF2EC`（浅芽微底） | `#1F2B26` | 卡片内嵌折叠块、AI 润色台（无嵌套实线框） |
| `--ink` / `--tone-ink` | `#16211C`（松烟墨） | `#EDF2EE` | 主标题与正文，白底对比度 `15.8:1` |
| `--muted` / `--tone-ink-muted` | `#4E5D55`（苔石灰） | `#9EAE9F` | 辅助文案，白底对比度 `6.7:1`（远超 `4.5:1`） |
| `--primary` / `--tone-primary` | `#176B52`（深林青松） | `#238E6C` | 主操作按钮底色（配 `#FFFFFF` 文字，对比度 `6.4:1`） |
| `--primary-hover` | `#125641` | `#2AA37D` | 主按钮悬停态 |
| `--accent-soft` | `#E2F1EA`（新芽浅底） | `rgba(36, 155, 118, 0.18)` | 导航激活底、上传区高亮、状态胶囊 |
| `--line` / `--line-strong` | `#DFE5DC` / `#C7D1C4` | `#26332D` / `#35473F` | 卡片外轮廓与输入框描边 |

### 1.3 排版与空间尺度
- **展示字栈（`--campus-font-display`）**：`"Source Han Serif SC", "Noto Serif CJK SC", "STSong", "Songti SC", "PingFang SC", serif`，仅作用于 `.campus h1:not(.eb-sheet *)`、`.campus-slogan-heading` 与 `.discovery-modal-title`。
- **界面字栈（`--tone-font-sans`）**：`"HarmonyOS Sans SC", "MiSans", "PingFang SC", "Noto Sans CJK SC", "Microsoft YaHei UI", sans-serif`，字重严格控制在 `400 / 500 / 600`，最小字号 `>= 12px`。
- **按钮尺度秩序**：修复 `.campus-form`（`display: grid`）下直接子按钮默认 `justify-self: stretch` 撑满整行的缺陷——将表单内独立按钮默认设为 `justify-self: start; width: auto;`，仅在移动端底部主操作或特定窄卡片内按需满宽。

---

## 2. 四大指定组件重构与架构边界

### 2.1 档案页底部保存操作栏（`ProfilePage.jsx` + `campus.css`）
- **根因清除**：在 `campus.css` 中显式声明 `.campus .campus-fieldset { background: transparent; border: 0; border-radius: 0; padding: 0; margin: 0; box-shadow: none; }`，阻断 `tone-core.css` `:where(.tone-app fieldset)` 的 `#ffffff` 白底注入。
- **结构升级**：将 `ProfilePage.jsx:352-356` 的 `.profile-save-group`（原 `display: contents`）升级为实体吸底/收尾操作卡 `.profile-save-bar`：
  - 外观：`position: sticky; bottom: 16px; z-index: 15;`（移动端 `bottom: calc(68px + env(safe-area-inset-bottom, 0px))` 或静态收尾卡片，确保绝不遮挡底部导航且不覆盖正在输入的控件），半透明纸白毛玻璃背景 `rgba(255, 255, 255, 0.92)` + `1px solid var(--line)` + 柔和悬浮阴影 + `16px 20px` 充裕内边距。
  - 布局：左侧显示状态提示（`dirty` 时带青绿呼吸圆点提示「有未保存的修改 · 一次保存所有栏目的修改。」，未修改时温和提示「一次保存所有栏目的修改。」），右侧并排放置次级按钮 `放弃本次档案编辑` 与主按钮 `保存档案与成长材料`（保持原有 `type="submit"`、`disabled` 与 `window.confirm` 逻辑完全不变）。

### 2.2 岗位录入/编辑页卡片容器与间隙（`JobsPage.jsx` + `JobsPage.css`）
- **编辑器卡片化**：为 `JobsPage.jsx:437` 的 `#jobs-editor-form`（及列表面板 `.jobs-board`）赋予明确卡片表面（`.jobs-surface-card`：`background: var(--card); border: 1px solid var(--line); border-radius: 18px; padding: 24px 28px; box-shadow: var(--tone-shadow-card)`，移动端 `padding: 18px 16px`）。
- **标题与网格节奏修复**：
  - `<legend>`（`岗位资料` / `岗位详情（仅发布者可编辑）`）设为 `display: block; width: 100%; padding: 0 0 12px; margin-bottom: 4px; border-bottom: 1px solid var(--line); font-size: 17px; font-weight: 600;`（保留 `hidden={Boolean(leaf)}` 行为）。
  - 修正 `.campus-form .campus-grid { margin-top: 0; }`，消除表单内双列网格上方突兀的 `20px` 断层。
  - 底部 `保存岗位` / `保存并继续` 放入带顶部分隔线的操作行，宽度自适应（桌面端 `min-width: 148px`，移动端满宽易点按），彻底告别 `0px` 贴边黑砖条。

### 2.3 全站统一风格文件上传区（`JobImageImport.jsx` + `ImportPanel.jsx` + `campus.css`）
- **无障碍与测试零破坏设计**：
  - `JobImageImport.test.jsx`、`JobsPage.test.jsx:42`（断言 `expect(await screen.findByLabelText('添加岗位截图')).toBeVisible()`）和 `ImportPanel.test.jsx:144`（断言 `expect(screen.getByLabelText('上传已有简历')).toBe(input)`）要求保留真实可见的 `<label>文案<input type="file" ... /></label>` 结构，绝不能使用 `display: none` 或 `opacity: 0` 隐藏 `<input>`。
  - 方案：为上传 `<label>` 增加类名 `.campus-upload-zone`（虚线青松描边 `1.5px dashed var(--accent-border)`、微青芽底色 `var(--subtle)`、圆角 `14px`、内边距 `18px 20px`、置顶上传 SVG 装饰图标 `aria-hidden="true"` 与辅助规格提示），内部 `<input type="file" className="campus-file-input">` 设为无外框透明底（排除 `.campus input` 的普通文本框边框），并通过 `.campus-file-input::file-selector-button` 将选择按钮渲染为与全站一致的深林青松/白底描边圆角按钮（`height: 38px; padding: 0 16px; border-radius: 10px; font-weight: 500; margin-right: 12px;`）。
  - 拖拽高亮：在 `JobImageImport` 与 `ImportPanel` 上传区支持拖拽悬停态 `.is-dragover` 高亮反馈。

### 2.4「没简历也可以给我讲讲你感兴趣的事」轻量弹出小窗（`DiscoveryModal.jsx` + `HomePage.jsx` + `DiscoveryPage.jsx`）
- **组件契约**：新建 `frontend/src/campus/components/DiscoveryModal.jsx`：
  - Props：`{ open, onClose, standalone = false }`。
  - 核心业务逻辑复用原 `DiscoveryPage.jsx` 的并发锁 `lock`、`POST /api/interview/discovery/start`（`{ language: 'zh', questionCount: 8 }`）、`savedId` 幂等恢复、`RequestError` 渲染及失败防重提示文案。
  - **键盘与焦点无障碍（遵循 `ui-ux-pro-max` Modal Dialog Focus 规范）**：
    - `open && !standalone` 时渲染半透明遮罩 `.campus-modal-backdrop` 与居中弹窗卡片 `.campus-modal-card`（`role="dialog"`, `aria-modal="true"`, `aria-labelledby="discovery-modal-title"`，宽度 `min(480px, calc(100vw - 32px))`）。
    - 打开时记录 `document.activeElement`，将焦点移入弹窗标题或主操作按钮；监听 `keydown` 实现 `Tab / Shift+Tab` 循环焦点锁定与 `Escape` 关闭（`busy` 请求进行中禁用意外关闭）；卸载/关闭时将焦点精确归还触发元素。
    - 布局层次：顶部带幼苗微标与右上角关闭图标按钮（`aria-label="关闭窗口"`，`44×44px` 热区），中部简洁两段说明，主操作栏为圆润得体的 `开始聊聊` 主按钮，底部以轻量分隔栏横向排布两个次级胶囊入口 `查看或继续已有交流` 与 `准备正式面试`（不再是裸露下划线链接）。
- **路由与测试双兼容**：
  - `HomePage.jsx`（以及 `HistoryPage.jsx:137` 空状态入口）：保留 `<Link className="campus-interest-entry" to="/discovery" onClick={handleOpenDiscovery}>没简历也可以给我讲讲你感兴趣的事</Link>`。当普通左键点击（`event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey`）时，`event.preventDefault()` 并在当前页直接打开 `<DiscoveryModal open={discoveryOpen} onClose={() => setDiscoveryOpen(false)} />`！
    - 这样 `HomePage.test.jsx:16`（检查 `role="link"` 且 `href="/discovery"`）100% 原生通过；中键/新标签页打开也能正常工作；普通点击则零页面跳转、瞬间弹出优雅小窗！
  - `DiscoveryPage.jsx`（深链 `/discovery` 兜底）：渲染 `<DiscoveryModal open standalone onClose={() => navigate('/')} />`（居中紧凑小窗卡片形态，关闭按钮返回首页），既保证直接访问 `https://.../career-sprout/discovery` 不再是满屏臃肿黑条，又完全兼容 `CampusApp.jsx` 的 `/discovery` 路由懒加载契约。

### 2.5 浏览器标签页 SVG Favicon、品牌嫩芽徽章与全站编辑室 SVG 视觉语言（`favicon.svg` + `index.html` + `art/*`）
- **品牌图形母题（Book-Cradle Botanical Shoot / 书页新芽）**：
  - 摒弃原本三笔火柴棍式的 `SproutBrandMark`，设计具有「职芽编辑室」识别度的品牌标志：底部为柔和展开的**书页/种子托弧线**（象征真实经历与档案积淀），向上生长出**一主一辅不对称舒展双叶与晨露微芽点**（主叶带半透明填充层 `fillOpacity="0.22"` 与清晰叶脉弧线，辅叶轻盈呼应）。
  - **徽章托盘（`.campus-brand-mark`）**：采用深林青松微渐变（`linear-gradient(145deg, #1E7D60 0%, #135843 100%)`）、细腻顶部内高光（`inset 0 1px 0 rgba(255,255,255,0.22)`）与圆润连续圆角（`9px` / 侧栏 `8px`），侧栏顶部「回首页」升级为温润轻描边胶囊徽标。
- **浏览器标签页图标（`frontend/public/favicon.svg` + `frontend/index.html`）**：
  - 新增独立自包含矢量文件 `frontend/public/favicon.svg`（`32×32` 视口，深林青松圆角底板 `#176B52` + 纯白/浅芽绿双层书页新芽图形，在深色与浅色浏览器标签栏下均清晰醒目）。
  - 修改 `frontend/index.html:5,7`：主图标切换为 `<link rel="icon" type="image/svg+xml" href="%BASE_URL%favicon.svg" />`，`theme-color` 更新为 `#176B52`（保留 `public/speed.png` 原文件不删，确保零静态资源断链风险）。
- **全站导航与页头插画 SVG 系统升级（`Decor.jsx`、`ProfileArt.jsx`、`WorkspaceHeading.jsx`）**：
  - **导航与分栏小图标（`Decor.jsx` 四大核心图标 + `ProfileArt.jsx` `ProfileMotif`）**：统一 `24×24` 视口、`1.6px` 圆润笔画，并引入 `currentColor` `0.14` 透明度的双色调（Duotone）块面点缀（帽顶、罗盘指针、书页折角、麦克风音腔），让小图标既有书卷气又不显单薄。
  - **工作台与档案页头插画（`WorkspaceHeading.jsx` + `ProfileArt.jsx`）**：清理旧版遗留的 `stroke="var(--warn)"` 突兀橙褐色和繁杂碎线，改用统一的三层植物编辑室色调——`--accent-soft` 有机底衬、`--card` 纯白卡片层、`--accent` 深林青松主描边与温润叶脉/星芒点缀，与新页面标题衬线字相得益彰。

---

## 3. 跨页面一致性巡检范围（方案 A 全站覆盖）

在不改动任何业务状态机与 API 调用的前提下，统一巡检并润色：
1. **外壳与导航（`CampusApp.jsx` + `campus.css`）**：雾青侧栏、圆润纯白激活项配森林青竖条、移动端磨砂玻璃底栏。
2. **首页门户（`HomePage.jsx`）**：人文衬线口号标题、「接着上次的进度 / 从这里开始」主推卡片、无边框微青示例折叠区、2×2 核心能力卡片悬停微浮与图标盒配色。
3. **个人档案（`ProfilePage.jsx`）**：分段胶囊导航、卡片分组间距、底部 `.profile-save-bar` 吸底/收尾保存栏、导入面板上传区。
4. **找个方向（`JobsPage.jsx` + `JobImageImport.jsx`）**：岗位列表目录卡、岗位资料标准内边距卡片、统一拖拽上传区。
5. **做简历（`ResumePage.jsx` + `ResumePage.css`）**：分段切换器、编辑器卡片与 AI 润色工作台色调统一，严格保护 `.eb-sheet` A4 纸面。
6. **练面试与练习间（`InterviewPage.jsx` + `InterviewSessionPage.jsx`）**：准备单步骤卡片化；沉浸练习间切换至松夜暗色阶（`#101614` / `#17201C` / `#249B76`）。
7. **历史档案 / 登录 / 教师端（`HistoryPage.jsx` / `AuthPage.jsx` / `TeacherPage.jsx`）**：按钮自适应宽度、Clerk 登录框主色令牌同步为 `#176B52` / `#16211C`、教师端工作台面板留白统一。

---

## 4. 风险控制与回滚策略

- **零服务器污染保证**：所有操作限定于本地工作区与本地 `vite` / `vite preview` 进程；绝不执行 `ssh`、`scp`、`docker push`、`git push` 或任何远端切流脚本。
- **回滚点**：所有改动集中于 `frontend/src/campus/` 下的样式表与少量展示层 JSX（`DiscoveryModal.jsx`、`HomePage.jsx`、`DiscoveryPage.jsx`、`ProfilePage.jsx`、`JobsPage.jsx`、`JobImageImport.jsx`、`ImportPanel.jsx`、`AuthPage.jsx`），可随时单文件或整批 `git checkout` 无损回退。
