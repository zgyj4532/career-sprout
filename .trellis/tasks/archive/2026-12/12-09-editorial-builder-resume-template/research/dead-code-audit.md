# CareerSprout 无用/休眠代码全量审计与依赖闭包分析

## 1. 仓库当前代码规模基线（`git ls-files` 实测）

- **纯源码文件（`.js/.jsx/.ts/.tsx/.mjs/.cjs/.css/.scss`，不含压缩诊断包）**：共 **2,103 个文件，335,583 行**（50% 目标 = **167,791 行**）。
- **全部受跟踪文本文件（含 JSON / Markdown / 配置 / 脚本）**：共 **2,953 个文件，399,345 行**（50% 目标 = **199,672 行**）。

### 按模块分布（纯源码 Top 模块）

| 模块路径 | 文件数 | 源码行数 | 占总源码比例 | 当前运行状态 |
|---|---:|---:|---:|---|
| `frontend/src/components/portfolio/**` | 1,177 | 172,625 | **51.4%** | 上游休眠（校园版完全未引用） |
| `frontend/src/components/`（其余上游组件） | 210 | 33,272 | **9.9%** | 仅 `CopyButton.jsx`、`interview/QuestionAnalysisCard.jsx` 被校园版旧单测引用，其余休眠 |
| `frontend/src/pages/**` | 92 | 27,142 | **8.1%** | 仅 `Analytics.jsx` 被 `LegacyAnalytics.test.jsx` 引用，其余休眠 |
| `backend/src/services/**` | 90 | 20,006 | **6.0%** | 部分被校园版共享，大量上游爬虫/作品集/周报服务未挂载 |
| `frontend/src/campus/**` | 96 | 12,491 | **3.7%** | **校园版核心活跃代码** |
| `frontend/src/components/resume/**` | 78 | 11,009 | **3.3%** | 上游 60 套旧英文简历画廊（校园版未挂载） |
| `backend/src/routes/**` | 37 | 8,987 | **2.7%** | `campusServer.js` 仅挂载 `resume/interview/enhance/userProfile` 4 个共享路由 |
| `backend/src/templates/**` | 12 | 7,070 | **2.1%** | 上游作品集服务端模板（校园版未挂载） |
| `backend/src/campus/**` + `campusServer.js` | 52 | 6,844 | **2.0%** | **校园版后端核心活跃代码** |

## 2. 校园版活跃依赖闭包追踪结果

### 2.1 前端活跃闭包（从 `main.jsx`、`frontend/src/campus/**`、`src/test/setup.jsx` 递归追踪）
除 `frontend/src/campus/**` 外，校园版（含校园单测）仅引用以下 **13 个外部文件**：
- 入口与测试基座：`frontend/src/main.jsx`、`frontend/src/test/setup.jsx`
- 共享面试计分工具（亦在 `verify-phase1.mjs:65` 的 `frontend-campus-lint` 名单中）：
  - `frontend/src/utils/interviewScores.js`
  - `frontend/src/utils/interviewDifficulty.js`
  - `frontend/src/utils/interviewAnalyzer.js`
- 旧兼容回归单测（`LegacyAnalytics.test.jsx`、`LegacyQuestionAnalysis.test.jsx`）引用的 8 个文件：
  - `frontend/src/pages/Analytics.jsx`
  - `frontend/src/components/interview/QuestionAnalysisCard.jsx`
  - `frontend/src/components/CopyButton.jsx`
  - `frontend/src/services/api.js`、`frontend/src/stores/useAIConfigStore.js`、`frontend/src/stores/useGithubConfigStore.js`、`frontend/src/utils/encryption.js`、`frontend/src/utils/logger.js`

### 2.2 后端与部署活跃闭包（从 `campusServer.js`、`productionSecrets.js`、`backend/src/campus/**`、`test:campus`、`verify-phase1.mjs` 共享测试追踪）
- 活跃闭包共计 **145 个文件，约 19,556 行**。
- 未被 `campusServer.js`、`productionSecrets.js` 及校园/共享验证链路引用的上游休眠后端文件共 **226 个文件，约 44,866 行**（对应 `backend/src/campus/profile.js` 中 `DISABLED_PREFIXES` 永久禁用的 `portfolio`、`payments`/Razorpay、`fellowship`、`community` Appwrite/Firebase、`outreach`、`job-alerts`、`bullBoard`、`recruiter`、`roast`、`projectVisualizer`、`repoAnalyzer` 等模块）。
- 生产容器校核：`backend/Dockerfile.campus` 启动 `src/campusServer.js`（`deploy/career-sprout/compose.yml` 启动 `src/productionSecrets.js` -> `campusServer.js`）；`frontend/Dockerfile.campus` 构建 `VITE_APP_PROFILE=campus-local`。

## 3. 三档可选清理范围与影响对比

1. **档位 A（已确认采用 · 精准削减 ~59.1% 纯源码 / ~50.2% 全仓受跟踪文本行）**：
   - 物理删除五大完全废弃且无借鉴价值的子系统（合计约 **1,315 个受跟踪文件，~19.83 万行纯源码 / ~20.06 万行受跟踪文本**）：
     1. **Portfolio & Standalone 作品集全套子系统**（`frontend/src/components/portfolio/**`、`frontend/src/standalone/**`、`frontend/src/components/landing/aiEditor/**`、`backend/src/templates/**`、`backend/tests/templates/**`、`frontend/public/templates/**`、`vite.standalone.config.js` 及作品集路由/服务/校验器；保留 ~45 行 `Portfolio.model.js` 避免侵入 `admin.js`/`gdpr.js`）；
     2. **Payments & Webhook 第三方计费回调**（`payments.js`、`webhook.js`、`paymentService.js`、`Payment.model.js`、`Subscription.model.js`、`payment.schema.js`）；
     3. **Community & Fellowship 社交子系统**（`frontend/src/pages/fellowship/**`、`Community.jsx`、`CommunityHub.jsx`、`firebase/**`、`fellowships.js`、`community.js` 及控制器/模型；保留 ~35 行 `community.schema.js` 与 `appwriteDataService.js` 以零改动兼容 `schemas.test.js` 与 `jobAlerts.js`）；
     4. **ProjectVisualizer 3D 图谱玩具模块**；
     5. **ResumeRoast 娱乐吐槽模块**。
   - **完整保留所有有借鉴价值的上游模块**：`ResumeTemplates`（60 套简历模板与 `OrderedSections`）、`ResumeBuilder`、`Enhance`、`SkillGap`、`CareerPath`、`CoverLetter`、`InterviewPrep`、`LinkedInOptimizer`、`RepoAnalyzer`、`Outreach`、`JobSearch`、`SalaryEstimate`。
   - **外科式引用清理仅涉及 5 个路由/配置注册文件 + 3 个 `package.json` 脚本字段**：`frontend/src/App.jsx`、`frontend/src/data/featuresConfig.js`、`frontend/src/components/landing/illustrations/index.js`、`frontend/src/pages/index.js`、`backend/src/index.js`。
2. **档位 B（彻底收敛为纯职芽 Campus 单应用架构，清理约 78% ~ 86% 纯源码，约 26 万~29 万行）**：
   - 物理删除**全部**未被校园版活跃闭包引用的上游前端页面/组件（包括 `fullAppEntry.jsx`、60 套旧英文简历画廊 `components/resume/**`、50 套作品集 `components/portfolio/**`）以及**全部** `campusServer.js` 未挂载的上游废弃后端路由/控制器/服务（`backend/src/index.js` 等），同步收敛 `vite.config.js`、`package.json` 与 `verify-phase1.mjs`（移除 `--include-upstream` 分支）。
   - 新开发的 `EditorialBuilder` 高密度技术简历模板直接聚焦服务于**职芽校园版 `/resume`**（无需再向将被清理的上游旧英文画廊重复注册）。
