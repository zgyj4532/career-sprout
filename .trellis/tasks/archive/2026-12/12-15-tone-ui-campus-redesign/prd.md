# 基于 Tone UI 重设计校园前端视觉界面

## Goal

借鉴 Tone UI（`https://tonenote.chendahuang.com`，源码 `https://github.com/realchendahuang/tonenote`，`TN-BRAND-111` v12.0）的设计语言重设计职芽校园前端（`frontend/src/campus/`），并在修改任何真实业务代码之前，先交付高保真 **HTML 旧版 vs 新版对比原型与实拍对比截图**，供用户直观评审并决定是否执行正式改造。

## Confirmed Baseline Facts

- 当前生效前端位于 `frontend/src/campus/`（`VITE_APP_PROFILE=campus-local`），采用 React 19 + 原生分层 CSS，构建期与停用上游完整版及 Tailwind 图隔离（见 `.trellis/spec/frontend/directory-structure.md`）。
- 现有视觉（「旧版」）使用复古黄调羊皮纸背景（`#f4efe6` + 圆点平铺底纹）、米黄卡片（`#fffaf3` + `#d9d0c3` 实线边框）、大面积 `#0f6e56` 绿底胶囊按钮/激活态、Particles 粒子画布与倾斜大水印；沉浸面试间则突变为冷蓝紫暗色（`#0b1220` / `#0ea5e9`）。
- Tone UI v12.0 提供框架无关纯 CSS 核心（`@tone-ui/css` / `tone.css`、`@layer tone.tokens, tone.base, tone.components, tone.utilities`）与官方 `forest` 静态 OKLCH 主题预设（`#f7f7f5` Radix Sand 画布、`#ffffff` 纸面、`#1a1a17` 纯墨主色、`#1a7e64` 1% 森林绿功能点缀、暗色 `#111110` 暖炭黑），零远程字体外链、零 Tailwind 运行时依赖。

## Requirements

1. **前置评审门禁（本轮交付，不改 `frontend/` 源码）**：
   - 在任务目录 `research/` 下构建独立可离线打开的 HTML 视觉对比页（`research/comparison-preview.html`），还原职芽真实业务文案与三大核心场景：**① 首页门户（Portal）**、**② 做简历与 AI 润色工作台（Workspace）**、**③ 模拟面试沉浸练习间（Focus Room / Dark Polarity）**。
   - 使用真实浏览器对旧版与新版渲染结果进行同视口实拍截图（`research/screenshots/`），生成直观并排对比图供用户评审。
   - 在用户明确批准实施前，任务保持 `planning` 状态，`frontend/` 下所有业务代码与样式零改动。
2. **Tone UI v12.0 视觉重设计准则（批准后实施范围）**：
   - **90 / 9 / 1 色彩秩序**：90% Radix Sand 暖沙中性面（`--tone-bg: #f7f7f5`，卡片 `--tone-bg-surface: #ffffff`，侧栏与内嵌区 `--tone-bg-subtle: #f2f2ef`）；9% 纯墨文字与主操作按钮（`--tone-ink` / `--tone-primary: #1a1a17`）；1% OKLCH Forest 职芽绿（`--tone-accent: #1a7e64`）用于**左上角「职芽」幼苗品牌图标徽章（`#1a7e64` 底配纯白幼苗线稿 `#ffffff`）**、焦点双环、当前导航指示点、进度条与 AI 建议采纳态。
   - **暗色面试间统一**：面试间与暗色表面统一到 Tone UI 暖炭黑层级（`#111110` -> `#191918` -> `#222220` + 顶部 `1px` 漫反射高光 + `#17785e` / `#1fd8a4` OKLCH 森林绿），替代原有的冷蓝紫 `#0b1220` / `#0ea5e9`。
   - **以空间替代嵌套线框（Space Over Nested Borders）**：外层卡片采用 `--tone-shadow-card` 光学阴影边框与 Apple G² 连续曲率圆角阶梯（`16px` 卡片 / `10px` 控件 / `6px` 内部标签）；内部子区块（AI 润色台、历史版本项、折叠面板）采用无边框 `--tone-bg-subtle` 色调分层，移除粒点底纹、Particles 浮尘与倾斜大水印。
   - **浮层专属玻璃与双语排印**：布局面板保持 100% 实色不透明，仅顶栏与移动端底栏使用 `.tone-glass-bar`、分段切换滑块使用 `.tone-glass-pill-active`；字重严格锁定 `400 / 500 / 600`，字号下限 `>= 12px`，数字计数与计时器启用 `.tone-tabular`。
3. **业务与无障碍零回归约束**：
   - 保持品牌名「职芽 · CareerSprout」、双口号切换、四大核心导航名称（了解自己、找个方向、做简历、练面试）及所有路由路径不变。
   - 保持表单提交、AI 建议确认采纳（不自动覆盖正文）、`RequestError` 错误恢复、未保存离开拦截、Clerk 登录边界、懒加载精确提示文案（`第一次打开需要时间，请耐心等待`）、44×44px 触控热区及 390px/1440px 响应式行为不变。

## Acceptance Criteria

- [ ] Trellis 任务已创建且处于 `planning` 阶段，`prd.md`、`design.md`、`implement.md` 与 `research/` 归档完整。
- [ ] `research/comparison-preview.html` 可离线直接打开，支持并排（Side-by-Side）及单视图切换查看「旧版（当前职芽）」与「新版（Tone UI v12.0 设计）」在首页门户、做简历工作台、模拟面试间三大场景及 390px 移动端的真实渲染效果。
- [ ] 已通过真实浏览器生成高清新旧版对比截图并展示给用户，同时新版 DOM 通过 `tone-inspector.js` 合规校验（零嵌套边框、零 `<12px` 字号、零 `>600` 膨胀字重、对比度达标）。
- [ ] 用户评审确认前，`frontend/` 目录零修改；若用户批准实施，后续改造须通过 `npm test --prefix frontend -- src/campus`、`npm run lint --prefix frontend` 与 `VITE_APP_PROFILE=campus-local` 生产构建验证。

## Out of Scope

- 修改后端接口、数据模型、Clerk 鉴权策略或启用停用上游模块。
- 在 `campus-local` 构建中引入上游停用完整版的 Tailwind / Radix UI 依赖图。
- 更改产品名称、核心导航命名、路由 URL 或捏造无数据支撑的评分/匹配度指标。
