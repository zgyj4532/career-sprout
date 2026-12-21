# Implementation Plan: Tone UI v12.0 Campus Redesign

## Gate 0 — Visual Prototype & User Approval

- [x] Research Tone UI v12.0 (`TN-BRAND-111`) token schema, `forest` OKLCH preset, DOM Contracts v1, and 8-item Critic Rubric (`research/tone-ui-v12-alignment-research.md`).
- [x] Build standalone offline HTML comparison prototype (`research/comparison-preview.html`) showcasing Old vs New across Portal, Resume Workspace, Interview Focus Room, and 390px Mobile.
- [x] Capture actual browser screenshots into `research/screenshots/` and obtain user approval (with green `#1a7e64` sprout brand icon badge preserved).

---

## Phase 1 — Foundation & Token Layer

- [x] Add `frontend/src/campus/styles/tone-tokens.css`, `tone-core.css`, and `tone-theme-forest.css` (zero external font URLs, zero Tailwind imports).
- [x] Wire `@import` in `frontend/src/campus/base.css` and bridge `--paper` / `--card` / `--ink` / `--muted` / `--line` / `--accent` variables in `campus.css` to `--tone-*` tokens.
- [x] Add `.tone-app` root class to `CampusShell` in `frontend/src/campus/CampusApp.jsx` and `dark` + `data-theme="dark"` to `.campus-practice`, keeping `.eb-sheet` isolated for A4 PDF print fidelity.

## Phase 2 — Anchor Pages (`CampusApp`, `HomePage`, `ResumePage`)

- [x] Migrate `CampusApp.jsx` portal header (`.tone-glass-bar` backdrop), green sprout icon badge (`.campus-brand-mark`), desktop sidebar (`--tone-bg-sidebar` rail + `2.5px` `#1a7e64` active indicator), and 390px mobile bottom glass dock.
- [x] Migrate `HomePage.jsx` + `Decor.jsx`: remove `Particles` / `SpotlightCard` / tilted watermarks; upgrade icons to crisp `1.65px`-stroke Tone UI geometry; restyle continuation card, tonal example well, and 2×2 portal cards.
- [x] Migrate `ResumePage.css`: convert 4-tab view switcher and template switcher to zero-track segmented pills, convert nested bordered AI polish box and saved-version items to borderless `--subtle` tonal groups, and update primary/secondary actions.

## Phase 3 — Remaining Workspace Pages & Shared Components

- [x] Upgrade `ProfilePage` segmented category bar, borderless tonal accordions, and section cards in `campus.css` + `WorkspaceHeading.css`.
- [x] Upgrade `JobsPage.css`, `InterviewPage.css`, `InterviewSessionPage.css` (Warm Obsidian `#111110` / `#191918` focus stage, tabular counts, `1px` specular catchlight), and `AuthPage.jsx` Clerk theme variables.

## Phase 4 — Critic Pass & Verification Commands

- [x] Verify live React routes (`/`, `/resume`, `/profile`, `/interview/session/:id`) in Chrome CDP at 1440px Desktop & 390px Mobile (`overflow: false`, 0 console errors).
- [x] Run campus verification suite serially in WSL:
  - `npm test --prefix frontend -- src/campus --maxWorkers=1 --no-file-parallelism` -> 35 files, 372 tests passed
  - `npx eslint src/campus --quiet` -> 0 errors, 0 warnings
  - `VITE_APP_PROFILE=campus-local NODE_OPTIONS=--max-old-space-size=384 npm run build --prefix frontend` -> passed
