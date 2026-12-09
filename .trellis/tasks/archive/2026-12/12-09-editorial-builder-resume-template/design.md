# Technical Design (Parent Program): Tier-A Codebase Pruning + Editorial Builder Template

## 1. Two-Stage Program Architecture

1. **Stage 1 — Child Task `12-09-prune-unused-upstream-code`**:
   - Surgically removes `~1,315` tracked files (`~198.3k` pure source lines = `59.1%`; `~200.6k` tracked text lines = `50.2%`) across 5 self-contained dormant subsystems (`Portfolio + Standalone`, `Payments + Webhook`, `Fellowship + Community`, `ProjectVisualizer`, `ResumeRoast`).
   - Leaves minimal leaf stubs (`Portfolio.model.js`, `community.schema.js`, `appwriteDataService.js`) untouched where shared schema tests or retained upstream routes reference them, keeping surgical edits confined to 5 registry files (`frontend/src/App.jsx`, `frontend/src/data/featuresConfig.js`, `frontend/src/components/landing/illustrations/index.js`, `frontend/src/pages/index.js`, `backend/src/index.js`) plus `package.json` manifests.
2. **Stage 2 — Child Task `12-09-editorial-resume-template-showcase`**:
   - Adds ~1,100–1,400 lines of focused, zero-Tailwind shared presentation (`frontend/src/shared/resume-editorial/`), campus `/resume` showcase integration (`ResumeTemplateShowcase.jsx`, `ResumePage.jsx`, `mobileWorkspaceViews.js`), and upstream `ResumeTemplates` gallery adapter (`components/resume/templates/EditorialBuilder/index.jsx`).
   - Net repository reduction after Stage 2 remains **> 58% of pure source code** and **~50% of all tracked text lines**.

## 2. Boundary Invariants Across Both Stages

- **Campus Build Isolation**: `VITE_APP_PROFILE=campus-local` continues to bundle only `CampusApp.jsx` and its explicit pure-CSS closure; `HomePage` initial static JS gains `0` bytes.
- **Preserved Borrowable Upstream Modules**: `ResumeTemplates`, `ResumeBuilder`, `OrderedSections`, `ResumeContext`, `Enhance`, `SkillGap`, `CareerPath`, `CoverLetter`, `InterviewPrep`, `LinkedInOptimizer`, `RepoAnalyzer`, `Outreach`, `JobSearch`, and `SalaryEstimate` remain intact and import-clean.
- **Data & Deployment Safety**: `campusServer.js`, `productionSecrets.js`, `Dockerfile.campus`, `deploy/career-sprout/compose.yml`, and MongoDB/Redis contracts remain 100% unchanged.
