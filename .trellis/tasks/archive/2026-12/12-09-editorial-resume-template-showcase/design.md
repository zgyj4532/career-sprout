# Technical Design: Editorial Builder Resume Template & Campus Showcase

## 1. Module Boundaries (Preserving Campus Build Isolation)

- **`frontend/src/shared/resume-editorial/`** (imports **only `react`**, zero Tailwind, zero `ResumeContext`):
  - `editorialQr.js`: pure-JS ISO-18004 QR SVG path generator.
  - `editorialShowcaseData.js`: fully anonymized student Builder showcase model (`林知行 · linzhixing-dev`) + `EDITORIAL_MARKDOWN_SKELETON` + 6-layer writing guide items.
  - `editorialMarkdownParser.js`: XSS-safe inline tokenizer (`**bold**`, `` `code` ``) + `parseMarkdownToEditorialModel({ title, jobRole, text, profile })` with `null`-safe profile reads and zero fabricated metrics.
  - `EditorialBuilderSheet.jsx` & `EditorialBuilderSheet.css`: `960 × 1357` A4 logical canvas, `eb-*` scoped classes, all font sizes `>= 12px`.
  - `editorialPrint.js`: hidden same-origin `<iframe title="简历单页 A4 打印画布">` renderer with standalone `@page { size: A4 portrait; margin: 0 }` and `@media print { .eb-sheet { zoom: 0.8267; ... } }`.
- **Campus Workspace (`frontend/src/campus/`)**:
  - `mobileWorkspaceViews.js`: add `'templates'` to `resumeTabs`.
  - `components/ResumeTemplateShowcase.jsx`: Showcase vs Current Resume mode switch, 6-layer collapsible guide, `ResizeObserver` viewport scaler (`360px–1440px`), guarded skeleton apply button, over-length notice (`scrollHeight > 1357`), and print trigger.
  - `pages/ResumePage.jsx` & `ResumePage.css`: add `templates: '模板与范例'` view using sibling `hidden={view !== 'templates'}` section so `#resume-view-edit` form state never unmounts.
- **Preserved Upstream Gallery (`frontend/src/components/resume/` & `frontend/src/data/`)**:
  - `components/resume/templates/EditorialBuilder/index.jsx`: maps `useResume()` + `<OrderedSections />` into the `eb-*` visual layout.
  - Register `'EditorialBuilder'` in `ORDER_AWARE_TEMPLATE_IDS` (`OrderedSections.jsx`) and `resumeTemplates.js` (`ACCENT_PRESETS` + `_base`, category `Tech`).
