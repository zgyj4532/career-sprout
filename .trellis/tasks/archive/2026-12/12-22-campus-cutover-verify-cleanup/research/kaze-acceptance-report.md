# Kaze 真实浏览器双账号线上闭环验收报告（已脱敏）

**执行时间**：2026-12-22 03:20 ~ 12:12 (UTC+8)  
**线上版本**：`28a8351404747b591d03ce6d046a2a06e5e94320`（`https://crayzamb.cloud/career-sprout`）  
**测试环境**：Kaze BrowserMCP（用户真实 Chrome 桌面窗口，视口实测 `1300px` 宽）

---

## 1. 全量分项验收矩阵（双账号 100% 闭环 PASS）

| 验收项目 | 状态 | 实测证据摘要（均已去除邮箱原文、OTP、UID 与邀请 Token） |
|---|---|---|
| 正式账号 A（教师授权账号）Clerk 邮箱验证码登录 | **PASS** | 通过 Clerk `factor-one` 邮箱一次性验证码完成真实线上会话登录，顶栏显示 `已登录`、`退出登录` 与服务端 `CAMPUS_TEACHER_UIDS` 授权入口 `教师荐才`（`/career-sprout/teacher`）。 |
| 正式账号 B（学生账号）Clerk 注册与正式会话登录 | **PASS** | 用户在可见浏览器界面点击通过 Clerk `/register/protect-check` 验证并完成邮箱验证后成功建立正式学生会话（`authMode: "clerk"`, `isSignedIn: true`, `isTeacher: false`）。 |
| 跨账号私有资源隔离与教师角色越权拦截 | **PASS** | 1. 账号 B 请求账号 A 拥有的私有导入草稿 `GET /api/campus/imports/6af164fc4d8d1ffd056f0073` 严格返回 **`404`**（零路径或字节泄露）；<br>2. 账号 B 访问 `/career-sprout/teacher` 显示无权限提示，调用 `GET /api/campus/teacher/classes` 严格返回 **`403 TEACHER_REQUIRED`**；<br>3. 账号 B 查看 `GET /api/campus/jobs` (`200`) 可正常读取账号 A 发布的公开岗位 `前端开发实习生`（`status: "published"`）。 |
| 学生端核心业务闭环（简历保存 + DeepSeek AI 润色 + 无头 Chromium 中文 PDF 导出） | **PASS** | 账号 B 在 `/career-sprout/resume` 创建并保存简历（测试数据），触发线上 DeepSeek `AI 润色建议` 返回 `核对后再采纳`（未自动覆盖编辑器原文，`editorNotAutoOverwritten: true`）；调用 `/api/resumes/:id/download` 实测 `USER node` (`uid=1000`) 容器内无头 Chromium + `fonts-noto-cjk` 导出真实中文 PDF（`status: 200`, `application/pdf`, `92,243` bytes, 魔数 `%PDF-`）。 |
| 双账号原生 `window.confirm` 未保存离开保护（`UnsavedWorkProvider.jsx:17-22`） | **PASS** | 在账号 A（`/profile` -> `/jd`）与账号 B（`/resume` -> `/jd`）分别制造未保存脏状态后跨 `pathname` 切换导航，均真实触发浏览器原生 `confirm` 对话框（`此页还有未保存的内容。离开会放弃这些编辑，是否继续？`）：<br>1. `dismiss`（取消）：保持原 URL 且未保存草稿 100% 保留；<br>2. `accept`（确定）：正常放行路由跳转。 |
| 教师端外壳复用、班级邀请创建与双账号授权荐才匹配闭环（第 2、5 项） | **PASS** | 1. `/career-sprout/teacher` 复用 `CampusApp.jsx` 校园外壳与 Tone UI v12（`#f7f7f5` / `#1a7e64`，`overflow: false`），成功创建测试班级 `职芽生产验收班-1928` 并生成 7 天有效邀请码；<br>2. 学生账号 B 在 `/career-sprout/profile?view=materials` 读取 `/api/campus/teachers` (`200`, `count: 1`)，通过 UI `明确授权这位教师` 授予荐才权限，并针对公开岗位生成及确认定向简历（`targetId: 6b29f818be8a817a19ead794`, `approved: true`, `revision: 1`）；<br>3. 顺序切回教师账号 A 在 `/career-sprout/teacher` 选择该岗位，实时匹配出账号 B 及其已确认定向稿，同时准确执行独立授权不静默扩大边界（`timeStatus: "unknown"` 下展示 `此学生仅有原独立授权，仍需学生确认定向稿且时间符合要求才能导出；该授权未扩大` 并禁用越界勾选）。 |
| 附带检出项（P2 外部配置提示）：Clerk Google OAuth 按钮 | **INFO / P2_CONFIG** | 登录/注册页点击 `使用 Google 继续` 时报 `Missing required parameter: client_id`（Clerk 生产实例开启了 Google Social Connection 但未配置自定义 Google OAuth Client ID；邮箱密码与邮箱验证码通道均正常可用）。 |

---

## 2. 真实性与脱敏声明

- 全部验收证据均来自 `https://crayzamb.cloud/career-sprout`（`28a8351404747b591d03ce6d046a2a06e5e94320`）真实 Clerk `pk_live_` 双账号会话；写入的测试班级、岗位与简历均明确标注为合成测试数据。
