# Kaze 真实浏览器线上验收报告（已脱敏）

**执行时间**：2026-12-22 03:20 ~ 03:30 (UTC+8)  
**线上版本**：`28a8351404747b591d03ce6d046a2a06e5e94320`（`https://crayzamb.cloud/career-sprout`）  
**测试环境**：Kaze BrowserMCP（用户真实 Chrome 桌面窗口，视口实测 `1300px` 宽）

---

## 1. 分项验收矩阵

| 验收项目 | 状态 | 实测证据摘要（均已去除邮箱原文、OTP 与邀请 Token） |
|---|---|---|
| 正式账号 A（教师授权账号）Clerk 邮箱验证码登录 | **PASS** | 通过 Clerk `factor-one` 邮箱一次性验证码完成真实线上会话登录，顶栏显示 `已登录`、`退出登录` 与服务端 `CAMPUS_TEACHER_UIDS` 授权入口 `教师荐才`（`/career-sprout/teacher`）。 |
| 原生确认框未保存离开保护（`UnsavedWorkProvider.jsx:17-22`） | **PASS** | 在 `/career-sprout/profile` 输入未保存草稿（合成测试数据标记 `[未保存测试]`）后点击侧栏跨 `pathname` 导航 `找个方向`（`/career-sprout/jd`），真实触发浏览器原生 `js_dialog`（`type: "confirm"`, 文案：`此页还有未保存的内容。离开会放弃这些编辑，是否继续？`）：<br>1. 选择 `dismiss`（取消）：页面保持在 `/career-sprout/profile`，未保存输入 `hasUnsavedMarker: true` 100% 保留；<br>2. 再次点击并选择 `accept`（确定）：页面正常放行跳转至 `https://crayzamb.cloud/career-sprout/jd`。 |
| 教师端复用校园外壳与 Tone UI v12 布局（验收第 5 项） | **PASS** | `/career-sprout/teacher` 正常渲染 `教师工作台`，根节点挂载 `.tone-app`（实测 `--tone-bg: #f7f7f5`、`--tone-accent: #1a7e64`），复用 `CampusApp.jsx` 主导航与侧栏结构，`scrollWidth (1300) == innerWidth (1300)`（`overflow: false`）。 |
| 教师端创建班级、生成 7 天邀请码与录入公开岗位（验收第 2 项教师侧） | **PASS** | 在 `/career-sprout/teacher` 成功创建测试班级 `职芽生产验收班-1928` 并生成有效邀请码；在 `/career-sprout/jd` 成功录入并发布测试岗位 `前端开发实习生`（标注为「生产切流闭环测试合成数据」）。 |
| 顺序登出与账号 B（学生邮箱账号）登录 / 注册流 | **BLOCKED_EXTERNAL（Clerk 反机器人门禁）** | 账号 A 点击 `退出登录` 清理会话后，使用账号 B 尝试 `/career-sprout/login`，线上 Clerk 实例返回 `我们无法找到具有这些信息的账户。`（该邮箱尚未在生产 Clerk 实例注册）。跳转 `/career-sprout/register` 提交注册后进入 Clerk 反机器人验证页 `/career-sprout/register/protect-check`（`正在验证请求`）。按安全红线严禁自动化工具绕过、等待或点击任何反机器人/CAPTCHA 门禁，已将该页面作为 deliverable 保留在可见浏览器标签页供人工点击完成后继续学生端入班确认与双账号隔离复核。 |
| 附带检出项（P2 外部配置提示）：Clerk Google OAuth 按钮 | **INFO / P2_CONFIG** | 登录/注册页点击 `使用 Google 继续` 跳转 Google OAuth 时报错 `Missing required parameter: client_id`（Clerk 生产实例开启了 Google Social Connection 但尚未填入正式 Google OAuth Client ID；邮箱密码与邮箱验证码登录通道正常可用）。 |

---

## 2. 真实性与边界声明

- 上述所有 `PASS` 项均基于线上 `28a8351404747b591d03ce6d046a2a06e5e94320` 真实容器与 Clerk `pk_live_` 正式会话实测；测试创建的班级与岗位均明确标注为合成测试数据。
- 账号 B 因尚未在生产 Clerk 注册且注册受 `/register/protect-check` 反机器人挑战保护，按 `.trellis/spec/project/campus-phase1/verification.md` 双层验收真实性准则如实标记为 `BLOCKED_EXTERNAL`，不伪造为 `PASS`。待用户在已保留的浏览器标签页完成人工验证与邮箱验证码确认后，可直接输入已创建的 `职芽生产验收班-1928` 邀请码完成学生端一次确认入班闭环。
