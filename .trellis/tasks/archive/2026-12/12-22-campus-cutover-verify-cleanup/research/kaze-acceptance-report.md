# Kaze 真实浏览器双账号与教师端全深度线上闭环验收报告（已脱敏）

**执行时间**：2026-12-22 03:20 ~ 14:25 (UTC+8)  
**线上版本**：`28a8351404747b591d03ce6d046a2a06e5e94320`（`https://crayzamb.cloud/career-sprout`）  
**测试环境**：Kaze BrowserMCP（用户真实浏览器桌面窗口，视口实测 `1300px` 宽）

---

## 1. 全量分项验收矩阵（双账号 + 教师端全深度子项 100% PASS）

| 验收项目 | 状态 | 实测证据摘要（均已去除邮箱原文、OTP、UID 与邀请 Token） |
|---|---|---|
| 正式账号 A（教师授权账号）与账号 B（学生账号）Clerk 正式会话 | **PASS** | 双账号均通过线上 Clerk `pk_live_` 真实认证登录；账号 A 具备 `CAMPUS_TEACHER_UIDS` 教师权限（`isTeacher: true`），账号 B 为普通学生身份（`isTeacher: false`）。 |
| 跨账号私有资源隔离与教师角色越权拦截 | **PASS** | 1. 账号 B 请求账号 A 私有导入草稿 `GET /api/campus/imports/6af164fc4d8d1ffd056f0073` 严格返回 **`404`**；<br>2. 账号 B 访问 `/career-sprout/teacher` 显示无权限守卫，直调 `GET /api/campus/teacher/classes` 严格返回 **`403 TEACHER_REQUIRED`**；<br>3. 账号 B 查询 `GET /api/campus/jobs` (`200`) 正常可见账号 A 发布的公开岗位 `前端开发实习生`（`status: "published"`）。 |
| 学生端核心业务闭环（简历保存 + DeepSeek AI 润色 + 无头 Chromium 中文 PDF 导出） | **PASS** | 账号 B 在 `/career-sprout/resume` 保存简历并触发线上 DeepSeek `AI 润色建议`，返回 `核对后再采纳`（未自动覆盖编辑器原文）；调用 `/api/resumes/:id/download` 在 `USER node` (`uid=1000`) 后端容器内通过 `/usr/bin/chromium` + `fonts-noto-cjk` 实测导出真实中文 PDF（`200 application/pdf`, `92,243` bytes, 魔数 `%PDF-`）。 |
| 双账号原生 `window.confirm` 未保存离开保护（`UnsavedWorkProvider.jsx:17-22`） | **PASS** | 在账号 A（`/profile` -> `/jd`）与账号 B（`/resume` -> `/jd`）制造未保存修改后跨 `pathname` 跳转，均真实触发浏览器原生 `confirm`（`此页还有未保存的内容。离开会放弃这些编辑，是否继续？`）：`dismiss` 保持原页且草稿不丢失，`accept` 正常放行跳转。 |
| 教师端外壳复用与 Tone UI v12 布局（验收第 5 项） | **PASS** | `/career-sprout/teacher` 复用 `CampusApp.jsx` 校园外壳与主导航，`.tone-app` 令牌（`#f7f7f5` / `#1a7e64`）生效，桌面及 `390px/360px` 移动端均 `overflow: false`。 |
| 班级邀请一次确认入班与荐才授权（验收第 2 项 · 子项 1） | **PASS** | 教师创建 `职芽生产验收班-深度补测` 并生成 7 天邀请码；学生账号 B 在 `/career-sprout/profile?view=materials` 输入邀请码点击 `查看邀请`，完整展示共享范围、AI 定向简历荐才用途及「这不是对全部个人数据的授权。退出立即撤回本班授权」声明，一次点击 `同意以上用途并加入班级` 成功入班（`已加入班级；你可以随时退出。`）。 |
| 班级学情展示与师生辅导建议互评闭环（深度子项 2） | **PASS** | 教师选择该班级查看 `当前班级 1 人` 及学生技能/经历/岗位差距卡片（零联系方式或原始面试泄露），写入并保存 `给学生的辅导建议`；切回学生账号 B 在 `辅导建议与反馈` 实时看到教师建议，填写 `我的反馈` 并保存成功（`反馈已保存。`）。 |
| 班级授权自动 AI 生成定向简历 + 批量导出 ZIP（验收第 2 项 · 深度子项 3a） | **PASS** | 教师选择岗位 `前端开发实习生` 后无需学生二次确认，自动调用 DeepSeek 为入班学生生成 `班级授权生成稿`（可展开 `查看本次生成的定向稿与变化`，自动勾选 `下载所选定向简历（1/20）`）；实测 `POST /api/campus/teacher/jobs/:id/export` 返回 **`200 OK`、真实 ZIP 压缩包 `92,578` bytes（魔数 `50 4b 03 04` / `PK\x03\x04`，清单 `[{ item: 1, file: "resume-01-r1.pdf", revision: 1, status: "included" }]`）**。 |
| 学生退班即时撤回授权、保留个人辅导历史与独立授权互不干扰边界（验收第 2 项 · 深度子项 3b） | **PASS** | 1. 学生点击 `退出班级并撤回授权` 触发原生 `confirm`（`退出后该班级带来的授权立即撤回...其他独立授权和其他班级不受影响`），确认后立即退班，**学生本人仍可继续查看自己的历史辅导记录**，且此前授予的原独立授权未被误删；<br>2. 切回教师号核验：班级立即变为 `当前班级 0 人`（教师无法再读取退班学生学情），使用退班前生成的 `targetId: 6b2a04f0be8a817a19ead797` 再次请求 `/export` 被严格拒绝（`manifest: [{ item: 1, status: "unavailable" }]`），同时候选接口显示 `{ classConsent: false, legacyConsent: true }` 且在 `timeStatus: "unknown"` 下保持「原独立授权未扩大」禁选边界。 |
| 零文字层扫描版 PDF 简历线上识别、`VISION_UNVERIFIED` 人工核对与刷新持久化（Issue #1 关闭条件第 1、4 项） | **PASS** | 上传单页零文字层扫描版 PDF（`80,196` bytes，`pdf-parse` 抽取原生文本长度 `0`），线上后端通过离线无头 Chromium 渲染 + 百炼 `qwen3.5-ocr` 识别 + DeepSeek 结构化生成草稿 `6b2a1596be8a817a19ead79d`（`blocks: [{ page: 1, kind: "page", status: "vision_unverified", len: 282 }]`）；展开 `查看原件与提取文字` 出现 `扫描识别文字，请核对原件`，勾选 3 处 `已核对这处，以上结果正确` 后确认落盘（`status: "saved"`, `changes` 覆盖 `profile` / `student` / `resume` 且对非空简历正文严格遵守“只补空位”防覆盖保护），整页 `reload` 后数据完整持久化。 |
| 导入简历驱动 2 题正式中文面试、逐题确认保存与 `available-v1` 缺失维度归一化反馈（Issue #1 关闭条件第 4 项） | **PASS** | 在 `/career-sprout/interview` 选择已保存岗位 `前端开发实习生` 与上述导入简历（自动带入最近保存简历且不自动开跑），设定 `2 题` 进入正式面试 `6b2a161abe8a817a19ead7a5`；DeepSeek 直接围绕扫描件识别出的“课程选课助手前端重构 / 虚拟列表缩短 40% / 无障碍测试”生成针对性深挖追问，经第 1 题 `保存并下一题` 服务端确认推进、第 2 题 `保存并查看反馈` 生成完整报告（`scoreVersion: "available-v1"`, `overallScore: 37`，已测文字维度 `relevance=21` / `clarity=50` / `confidence=50` 按有效权重 `0.4375 / 0.3125 / 0.25` 归一化，未测语音表达维度 `expression: { status: "unavailable", score: null, effectiveWeight: 0 }` 不计假 `0` 分）。 |
| 简历删除原生 `window.confirm` 取消保留、确认删除、刷新持久化与历史面试保留（Issue #1 关闭条件第 5 项） | **PASS** | 在 `/career-sprout/resume` -> `已保存版本` -> `管理` 点击 `删除`，真实触发浏览器原生 `js_dialog`（`window.confirm`）：首次选择 `dismiss`（取消）后简历完整保留在列表；二次点击选择 `accept`（确认）后简历立即移除，整页 `reload` 及直查 `GET /api/resumes` 均确认彻底删除（同时清理临时上传原件草稿 `DELETE /api/campus/imports/6b2a1596be8a817a19ead79d -> 200`），而关联历史面试 `GET /api/interview/6b2a161abe8a817a19ead7a5` 严格返回 **`200 OK`** 完整保留。 |
| 3–5 名线下新手学生试用 & 额外物理手机真机留痕（Issue #1 关闭条件第 2、3 项） | **NOT_RUN** | 按项目主理人决定不再安排线下新手学生试用与额外物理手机真机留痕；桌面与 `390px/360px` 多视口无横向溢出已验证，但严格遵守诚实验收规范，**如实标记为 `NOT_RUN`，不折算或伪造为 `PASS`**。 |
| 附带检出项（P2 外部配置提示）：Clerk Google OAuth 按钮 | **INFO / P2_CONFIG** | 登录/注册页点击 `使用 Google 继续` 报 `Missing required parameter: client_id`（Clerk 生产实例开启了 Google Social Connection 但尚未填入自定义 Google OAuth Client ID；邮箱密码与邮箱验证码通道正常可用）。 |

---

## 2. 真实性与脱敏声明

- 全部验收结果均来自线上 `28a8351404747b591d03ce6d046a2a06e5e94320` 生产环境真实双账号操作；测试班级、岗位、简历与辅导记录均明确标注为合成测试数据，报告及临时目录未保留任何邀请码或会话凭据。
