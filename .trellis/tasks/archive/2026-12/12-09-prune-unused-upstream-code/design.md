# Technical Design: Tier-A Unused Upstream Code Pruning

## 1. Surgical Boundary & Minimal-Touch Leaf Retention

Static import closure tracing across all `2,953` tracked files verified that keeping three tiny leaf files avoids invasive edits in unrelated shared tests and retained routes:
- Keep `backend/src/models/Portfolio.model.js` (~45 lines): referenced by `backend/src/routes/admin.js` and `gdpr.js` cascade-deletion lists.
- Keep `backend/src/schemas/community.schema.js` (~35 lines): tested directly by `backend/src/schemas/__tests__/schemas.test.js` (part of `verify-phase1.mjs` `backend-shared-tests`).
- Keep `backend/src/services/appwriteDataService.js` + `backend/src/config/appwrite.js` (~130 lines): imported by retained `auth.js`, `jobAlerts.js`, and `jobFetcher.js`.

With those 4 leaf files retained, **zero campus files** and **zero retained business service files** require modification. Only **5 registry/router files + 3 `package.json` scripts** require surgical import cleanup:

1. `frontend/src/App.jsx`: Remove lazy imports and `<Route>` blocks for `Portfolio*`, `TemplateGallery`, `TemplatePreviewOnly`, `Deployments`, `TestSocialLinks`, `Fellowship*`, `Community*`, `ProjectVisualizer*`, and `ResumeRoast*` (plus check `AppLayout.jsx` / navigation config for any direct imports).
2. `frontend/src/data/featuresConfig.js`: Remove feature cards whose landing/illustrations are deleted (`portfolio-builder`, `github-portfolio`, `project-visualizer`, `resume-roast`).
3. `frontend/src/components/landing/illustrations/index.js`: Remove exports of `PortfolioBuilderMockup` and `ResumeRoastMockup`.
4. `frontend/src/pages/index.js`: Remove re-export of `./Community` (and any other deleted page re-export).
5. `backend/src/index.js`: Remove imports and `app.use(...)` mounts for `portfolioRoutes`, `portfolioGithubRoutes`, `initGitHubSyncCron`, `communityRoutes`, `fellowshipRoutes`, `roastRoutes`, `projectVisualizerRoutes`, `webhookRoutes` (and `paymentsRoutes` if mounted).
6. `package.json`, `frontend/package.json`, `backend/package.json`: Remove `build:portfolio` script entries; remove `src/middleware/__tests__/portfolioValidator.test.js` and `src/routes/__tests__/webhook.test.js` from `backend/package.json` `scripts.test`.

## 2. Campus Runtime & Security Invariants

- `backend/src/campus/profile.js` keeps `DISABLED_PREFIXES` unchanged so requests to `/api/portfolio`, `/api/payments`, `/api/community`, `/api/fellowship`, `/api/roast`, `/api/project-visualizer`, `/api/webhooks` continue returning `404 CAMPUS_DISABLED` (`campusProfile.test.js` stays 100% valid).
- `package-lock.json` files are intentionally left untouched so `scripts/local/doctor.mjs` `checkLock()` continues passing without lockfile churn.

## 3. Rollback Plan

All deletions operate on Git-tracked files without database or environment side effects; `git checkout -- <path>` restores any path instantly if needed.
