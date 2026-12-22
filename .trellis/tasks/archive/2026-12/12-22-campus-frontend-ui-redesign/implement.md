# 执行计划：校园端「职芽编辑室」前端重构与本地预览交付

## 1. 有序实施清单（待用户批准规划并运行 `task.py start` 后执行）

1. **Step 1 — 建立「职芽编辑室」全站设计令牌与基础层冲突修复**
   - 更新 `frontend/src/campus/styles/tone-theme-forest.css` 与 `frontend/src/campus/campus.css`：
     - 切换至雾青纸底（`#F4F6F2`）、纯白书页（`#FFFFFF`）、浅芽微底（`#EEF2EC`）、松烟墨文字（`#16211C`）与深林青松主操作色（`#176B52`），以及练习间松夜暗色阶（`#101614` / `#17201C`）。
     - 引入人文衬线展示标题字栈（严格排除 `:not(.eb-sheet *)`）。
     - 修复 `.campus-fieldset` 白底零边距泄漏、`.campus-form` 子按钮满宽拉伸、`.campus-form .campus-grid` 顶部多余外边距及裸链接排版；同步 `AuthPage.jsx` Clerk 卡片主题变量。
2. **Step 2 — 重构个人档案底部保存栏（问题 1）**
   - 更新 `frontend/src/campus/pages/ProfilePage.jsx` 与 `campus.css`：将 `.profile-save-group` 升级为结构化 `.profile-save-bar` 底部保存操作卡（带未保存状态指示、充裕内外间距与桌面吸底/移动安全收尾布局）。
3. **Step 3 — 修复录入/编辑岗位「岗位资料」卡片内边距与操作区（问题 2）**
   - 更新 `frontend/src/campus/pages/JobsPage.jsx` 与 `frontend/src/campus/pages/JobsPage.css`：为岗位列表 `.jobs-board` 与岗位编辑器 `#jobs-editor-form` 赋予标准卡片表面、内边距、`<legend>` 分区标题下划线与底部自适应宽度操作栏。
4. **Step 4 — 重构全站统一风格文件录入/上传区（问题 3）**
   - 更新 `frontend/src/campus/components/JobImageImport.jsx`、`frontend/src/campus/components/ImportPanel.jsx` 与 `campus.css`：构建 `.campus-upload-zone` 拖拽/点击上传卡片与网页同款 `::file-selector-button` 按钮样式，保留原生 `<input type="file">` 节点可见性与无障碍标签。
5. **Step 5 — 实现「没简历也可以给我讲讲你感兴趣的事」轻量弹出小窗（问题 4）**
   - 新建 `frontend/src/campus/components/DiscoveryModal.jsx`（焦点移入、Tab 循环捕获、`Escape`/遮罩/关闭按钮收起、焦点归还、并发防重启动）。
   - 更新 `frontend/src/campus/pages/HomePage.jsx`、`frontend/src/campus/pages/HistoryPage.jsx` 与 `frontend/src/campus/pages/DiscoveryPage.jsx`：首页点击原位弹出小窗（保留 `href="/discovery"` 语义），直接访问 `/discovery` 呈现紧凑独立弹窗卡片。
   - 在 `frontend/src/campus/components/__tests__/DiscoveryModal.test.jsx`（或 `HomePage.test.jsx`）补充弹窗打开、启动交流、`Escape` 关闭与焦点归还回归测试。
6. **Step 6 — 重绘浏览器标签页 SVG Favicon、品牌嫩芽徽章与全站装饰/导航 SVG（问题 5）**
   - 新建 `frontend/public/favicon.svg`，并更新 `frontend/index.html` 将标签页图标指向 `%BASE_URL%favicon.svg`、同步 `theme-color` 为 `#176B52`。
   - 重绘 `frontend/src/campus/art/Decor.jsx`（`SproutBrandMark` 书页新芽品牌徽章、四大核心导航双色调图标及辅助图形），升级 `campus.css` 中 `.campus-brand-mark` 与 `.campus-back-badge` 质感。
   - 重构 `frontend/src/campus/art/WorkspaceHeading.jsx` 与 `frontend/src/campus/art/ProfileArt.jsx` 页头插画与分栏图标，清除旧版残留 `var(--warn)` 橙褐碎线，统一至「职芽编辑室」青松双色调矢量语言。
7. **Step 7 — 本地自动化验证（Tests + Lint + Build）**
   - 串行运行校园端单元测试、ESLint 与 `VITE_APP_PROFILE=campus-local` 生产构建，确保零回归、零样式隔离破坏。
8. **Step 8 — 本地真实浏览器渲染实拍与待审展示（严禁上传服务器）**
   - 在本机启动前端本地预览服务，使用真实浏览器访问并截取桌面端（`1440px`）与移动端（`390px`）实拍效果图（覆盖标签页 Favicon 与新版品牌嫩芽徽章、首页门户及导航 SVG、兴趣交流弹出小窗、档案页头插画与底部保存栏、岗位录入卡片及页头插画、岗位截图上传区、做简历工作台、练面试页），整理对比展示给用户审批。
   - **硬门禁**：到此停止并等待用户审阅；未经用户明确指示，不提交远端、不连接服务器、不上传镜像。

## 2. 验证命令

> 按 `.trellis/spec/frontend/quality-guidelines.md` 串行执行：

```sh
npm test --prefix frontend -- src/campus --maxWorkers=1 --no-file-parallelism
npm run lint --prefix frontend
VITE_APP_PROFILE=campus-local NODE_OPTIONS=--max-old-space-size=384 npm run build --prefix frontend
```

## 3. 高风险文件与回滚点

- `frontend/src/campus/campus.css` / `styles/tone-theme-forest.css`：严禁影响 `.eb-sheet` A4 简历打印纸面与 390px 按钮折行（`.campus button { white-space: normal }`）。
- `frontend/src/campus/components/ImportPanel.jsx` / `JobImageImport.jsx`：严禁破坏 `<input type="file">` 节点稳定性及 `toBeVisible()` 可见性。
- `frontend/src/campus/pages/ProfilePage.jsx` / `JobsPage.jsx`：严禁更改表单字段 `name`、保存对账逻辑与 `useUnsavedWork` 脏状态判定。
