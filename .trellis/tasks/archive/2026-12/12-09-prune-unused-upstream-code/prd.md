# 清理档位 A 无用上游代码（削减 ≥ 50% 项目代码）

## Goal

遵循 `.trellis/spec/project/campus-phase1/scope.md` 的安全裁剪原则（“不开发支付、作品集、社区；引用检查与基线回归通过后物理删除；共享组件、鉴权、隔离与测试禁止粗暴删除”），物理清理仓库中已永久停用且无借鉴价值的 **档位 A** 模块，将项目代码量削减 **≥ 50%**（纯源码削减 ~59%，全仓受跟踪文本削减 ≥ 50%），同时**完整保留**上游可借鉴的简历模板画廊、简历构建器、AI 润色、面试与职业成长模块。

## Confirmed Baseline & Scope

- **当前全仓基线（`git ls-files`）**：
  - 纯源码（`.js/.jsx/.ts/.tsx/.mjs/.cjs/.css/.scss`）：`2,103` 个文件，**`335,583` 行**。
  - 全仓受跟踪文本总计（含 JSON / Markdown / HTML / YAML / Shell）：`2,953` 个文件，**`399,345` 行**。
- **档位 A 物理删除范围（5 大独立废弃域，合计 ~1,315 个文件、~19.83 万行纯源码 / ~20.06 万行总文本）**：
  1. **作品集与独立作品集构建子系统（Portfolio & Standalone）**：`frontend/src/components/portfolio/**`、`frontend/src/standalone/**`、`frontend/src/components/landing/aiEditor/**`、`frontend/vite.standalone.config.js`、`frontend/src/standaloneEntry.jsx`、`frontend/public/templates/**`、`backend/src/templates/**`、`backend/tests/templates/**` 及作品集专属页面/路由/服务/校验器（保留极小模型文件 `Portfolio.model.js` 以免侵入 `admin.js` / `gdpr.js`）。
  2. **支付与第三方计费回调（Payments & Webhook）**：`backend/src/routes/payments.js`、`backend/src/routes/webhook.js`、`backend/src/routes/__tests__/webhook.test.js`、`backend/src/services/paymentService.js`、`Payment.model.js`、`Subscription.model.js`、`payment.schema.js`。
  3. **社区与 Fellowship 社交子系统（Community & Fellowship）**：`frontend/src/pages/fellowship/**`、`frontend/src/components/fellowship/**`、`frontend/src/pages/Community.jsx`、`frontend/src/pages/hubs/CommunityHub.jsx`、`firebase/**`、`firebase.json`、`backend/src/routes/fellowships.js`、`backend/src/routes/community.js`、`communityAppwriteController.js`、`communityFirebaseController.js` 及 Fellowship 模型/Schema（保留极小共享 `community.schema.js` 与 `appwriteDataService.js` 以免侵入 `schemas.test.js` 与 `jobAlerts.js`）。
  4. **ProjectVisualizer 3D 图谱演示模块**：`frontend/src/pages/ProjectVisualizer/**`、`frontend/src/components/projectVisualizer/**`、`ProjectVisualizerLanding*`、`backend/src/routes/projectVisualizer.route.js`、`projectVisualizer.service.js`。
  5. **ResumeRoast 娱乐吐槽模块**：`frontend/src/components/roast/**`、`ResumeRoast*.jsx`、`RoastHub.jsx`、`useRoastStore.js`、`ResumeRoastMockup.jsx`、`backend/src/routes/roast.js`、`roastOrchestrator.js`、`ResumeRoast.model.js`、`roast.schema.js`。

## Requirements

- **R1（物理删除与代码削减 ≥ 50%）**：通过 Git 物理移除上述 5 大废弃域文件，使全仓纯源码行数减少 **≥ 55%**（≥ 184,570 行）且全仓受跟踪文本总行数减少 **≥ 50%**（≥ 199,673 行）。
- **R2（零悬空引用外科清理）**：精准清理保留入口与配置中的已删模块引用（`frontend/src/App.jsx`、`frontend/src/data/featuresConfig.js`、`frontend/src/components/landing/illustrations/index.js`、`frontend/src/pages/index.js`、导航链接、`backend/src/index.js`），并同步移除 `package.json` / `frontend/package.json` 中的 `build:portfolio` 脚本及 `backend/package.json` `scripts.test` 中已删除的 `portfolioValidator.test.js` 与 `webhook.test.js`。
- **R3（校园版 100% 零改动/零回归）**：不触碰 `frontend/src/campus/**`、`backend/src/campus/**`、`campusServer.js`、`productionSecrets.js`、`Dockerfile.campus`、`deploy/career-sprout/**` 及 `backend/src/campus/profile.js` 中的 `DISABLED_PREFIXES` 安全拦截契约。
- **R4（保留上游可借鉴模块完整可用）**：完整保留上游 `ResumeTemplates`（60 套简历模板与 `OrderedSections`）、`ResumeBuilder`、`Enhance`、`SkillGap`、`CareerPath`、`CoverLetter`、`InterviewPrep`、`LinkedInOptimizer`、`RepoAnalyzer`、`Outreach`、`JobSearch`、`SalaryEstimate`，确保上游保留测试与 Lint 通过。

## Out of Scope

- 不卸载 `package-lock.json` 中可能被共享模块间接依赖的 npm 包（避免重生成锁文件引发依赖漂移风险，遵循 `scope.md` 锁定依赖稳定性）。
- 不在本子任务中添加新简历模板功能（由子任务 2 独立交付）。

## Acceptance Criteria

- [ ] **AC1（削减比例实测达标）**：执行统计脚本核验 `git ls-files` 当前受跟踪代码：纯源码较 `335,583` 行净削减 **≥ 55%**，全仓受跟踪文本较 `399,345` 行净削减 **≥ 50%**。
- [ ] **AC2（零悬空导入）**：全仓静态导入扫描确认所有保留的 `.js/.jsx/.mjs` 文件不存在指向已删除文件的相对或 `@/` 导入。
- [ ] **AC3（校园版全门禁通过）**：`backend` `test:campus`、共享 schema/service 单测、校园前端 Vitest、校园前后端 ESLint，以及 `VITE_APP_PROFILE=campus-local NODE_OPTIONS=--max-old-space-size=384` 构建全部通过。
- [ ] **AC4（保留上游门禁通过）**：保留的上游前端 Vitest（含 `resumeSectionOrder`、`resumeBuilderMount`）与前后端 `npm run lint` 全部通过。
