# Implementation Plan: Tier-A Unused Upstream Code Pruning

## 1. Ordered Execution Checklist

1. **Snapshot Baseline Metrics**
   - [ ] Record pre-cleanup `git ls-files` pure source lines (`335,583`) and total tracked text lines (`399,345`).
2. **Delete Tier-A Dormant Directories & Files**
   - [ ] Delete Portfolio & Standalone modules (`frontend/src/components/portfolio/`, `frontend/src/standalone/`, `frontend/src/components/landing/aiEditor/`, `frontend/public/templates/`, `backend/src/templates/`, `backend/tests/templates/`, `frontend/vite.standalone.config.js`, `frontend/src/standaloneEntry.jsx`, and portfolio pages/routes/services/validators).
   - [ ] Delete Payments & Webhook modules (`payments.js`, `webhook.js`, `webhook.test.js`, `paymentService.js`, `Payment.model.js`, `Subscription.model.js`, `payment.schema.js`).
   - [ ] Delete Fellowship & Community UI/Routes (`frontend/src/pages/fellowship/`, `frontend/src/components/fellowship/`, `Community.jsx`, `CommunityHub.jsx`, `firebase/`, `firebase.json`, `fellowships.js`, `community.js`, community controllers, and Fellowship models/schemas).
   - [ ] Delete `ProjectVisualizer` and `ResumeRoast` frontend/backend modules.
3. **Clean Registry Imports & Manifest Scripts**
   - [ ] Prune deleted lazy imports and `<Route>` declarations in `frontend/src/App.jsx` (and verify `AppLayout` / nav arrays have no broken imports).
   - [ ] Prune deleted feature entries in `frontend/src/data/featuresConfig.js`, `frontend/src/components/landing/illustrations/index.js`, and `frontend/src/pages/index.js`.
   - [ ] Prune deleted route imports/mounts and `initGitHubSyncCron` in `backend/src/index.js`.
   - [ ] Remove `build:portfolio` from `package.json` & `frontend/package.json`; remove `portfolioValidator.test.js` & `webhook.test.js` from `backend/package.json` `scripts.test`.
4. **Static Closure & Reduction Audit**
   - [ ] Run static import verifier across all remaining `.js/.jsx/.mjs` files to assert `0` unresolved local/`@/` imports.
   - [ ] Verify pure source reduction `>= 55%` and total tracked text reduction `>= 50%`.

## 2. Serial Validation Commands

```bash
# 1. Backend campus & shared tests
npm run test:campus --prefix backend

# 2. Frontend campus behavior tests
npm test --prefix frontend -- src/campus --maxWorkers=1 --no-file-parallelism

# 3. Retained upstream frontend tests
npm test --prefix frontend -- --maxWorkers=1 --no-file-parallelism

# 4. Frontend & backend ESLint
npm run lint --prefix frontend
npm run lint --prefix backend

# 5. Campus 384MiB production build
VITE_APP_PROFILE=campus-local NODE_OPTIONS=--max-old-space-size=384 npm run build --prefix frontend
```

## 3. Risky Files

- `frontend/src/App.jsx` & `backend/src/index.js`: Keep all retained routes (`ResumeTemplates`, `ResumeBuilder`, `Enhance`, `Interview*`, `SkillGap`, `CoverLetter`, `RepoAnalyzer`, `Outreach`, `JobSearch`, `Admin`, etc.) and unused-variable lint rules clean after removing deleted routes.
- `backend/package.json`: `scripts/local/verify-phase1.mjs:55` validates `scripts.test` token syntax (`node --test src/...test.js`), so preserve single-space `node --test ...` formatting when removing the 2 deleted test paths.
