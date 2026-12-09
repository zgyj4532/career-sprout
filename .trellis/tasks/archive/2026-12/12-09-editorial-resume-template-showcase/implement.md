# Implementation Plan: Editorial Builder Resume Template & Campus Showcase

## Prerequisite Check

- [ ] Confirm Child Task 1 (`12-09-prune-unused-upstream-code`) is implemented and all cleanup verification gates are green before running `task.py start 12-09-editorial-resume-template-showcase`.

## 1. Ordered Checklist

1. [ ] Implement `frontend/src/shared/resume-editorial/` (`editorialQr.js`, `editorialShowcaseData.js`, `editorialMarkdownParser.js`, `EditorialBuilderSheet.css`, `EditorialBuilderSheet.jsx`, `editorialPrint.js`).
2. [ ] Integrate campus `/resume` showcase (`mobileWorkspaceViews.js`, `ResumeTemplateShowcase.jsx`, `ResumePage.jsx`, `ResumePage.css`).
3. [ ] Register `EditorialBuilder` in preserved upstream gallery (`components/resume/templates/EditorialBuilder/index.jsx`, `OrderedSections.jsx`, `resumeTemplates.js`).
4. [ ] Add behavior & unit tests (`editorialMarkdownParser.test.js`, `ResumePage.test.jsx` template tab/skeleton/preview cases, `resumeSectionOrder.test.jsx` `EditorialBuilder` reorder case).

## 2. Serial Validation Commands

```bash
npm test --prefix frontend -- src/campus src/shared/resume-editorial --maxWorkers=1 --no-file-parallelism
npm test --prefix frontend -- src/__tests__/resumeSectionOrder.test.jsx --maxWorkers=1 --no-file-parallelism
npm run lint --prefix frontend
VITE_APP_PROFILE=campus-local NODE_OPTIONS=--max-old-space-size=384 npm run build --prefix frontend
```

- Real Chromium verification at `360px`, `390px`, `768px`, `1440px` (`scrollWidth <= innerWidth`), single-page A4 PDF check (`PDF_PAGES === 1`), bundle isolation check (`dist/assets` excludes `dummy_resume` / `ResumeContext`), and final net repository line-reduction check (`>= 50%`).
