# Technical Design: Tone UI v12.0 Alignment for CareerSprout Campus

## 1. Architecture & Isolation Boundary

`frontend/vite.config.js` isolates `VITE_APP_PROFILE=campus-local` at build configuration time via `@app-entry` (`src/campus/CampusApp.jsx`) and `@app-styles` (`src/campus/base.css` + `src/campus/campus.css`).

To adopt Tone UI (`TN-BRAND-111` v12.0) **without** breaking this isolation or pulling Tailwind/Radix into the campus bundle:
- Bundle Tone UI's pure-static CSS core (`@tone-ui/css` -> `src/campus/styles/tone-core.css`, `@layer tone.tokens, tone.base, tone.components, tone.utilities`) alongside the static OKLCH `forest` theme override (`src/campus/styles/tone-theme-forest.css`).
- Apply `.tone-app` at the `<div className="campus tone-app ...">` root in `CampusApp.jsx` (and `[data-theme="dark"]` on `.campus-practice` / `.campus-immersive` for the Interview Focus Room).
- Map legacy `.campus-*` custom properties (`--paper`, `--card`, `--ink`, `--muted`, `--line`, `--accent`) to Tone UI semantic tokens (`--tone-bg`, `--tone-bg-surface`, `--tone-ink`, `--tone-ink-muted`, `--tone-border`, `--tone-accent`) during incremental migration so no unmigrated component loses contrast mid-rollout.

## 2. Semantic Token & Component Contract Mapping

| Legacy Campus Token / Pattern | Tone UI v12.0 Token / Contract | Rationale |
| --- | --- | --- |
| `--paper: #f4efe6` + polka-dot `background-image` | `--tone-bg: #f7f7f5` (flat Radix Sand canvas) | Eliminates visual noise and yellow cast; 90% calm warm neutral |
| `--card: #fffaf3` + `1px solid #d9d0c3` | `--tone-bg-surface: #ffffff` + `--tone-shadow-card` | Optical shadow-border (`rgba(26,26,23,0.068)`) lifts cards cleanly off `#f7f7f5` |
| Nested `.resume-polish-box` / `.profile-accordion-item` border | `--tone-bg-subtle: #f2f2ef` (`border: 0`, concentric `--tone-radius-md`) | Enforces `TONE-007` / `TONE-018` Space Over Nested Borders |
| `button.primary` (`#0f6e56` green pill `999px`) | `.tone-btn[data-variant="primary"]` (`--tone-primary: #1a1a17`, `10px` G² squircle) | Enforces 90/9/1 rule: primary CTAs use Pure Ink; 1% `#1a7e64` reserved for brand sprout icon badge & growth/active signals |
| `.campus-brand` text-only wordmark | `.campus-brand` with `28px`/`24px` `--tone-accent-solid` (`#1a7e64`) squircle sprout icon badge + white sprout glyph (`--tone-ink-on-accent: #ffffff`) | User-approved 1% brand touchpoint keeping CareerSprout's living sprout icon green |
| `.campus-nav-item.is-active` (solid green block) | `--tone-bg-surface` / `--tone-bg-selected` + `6px` `#1a7e64` indicator + `font-weight: 500` | Quiet architectural sidebar rail instead of heavy saturated pills |
| `.resume-view-switch` (4-col bordered grid) | `.tone-segmented` + `.tone-glass-pill-active` thumb | Official Tone UI tactile segmented switcher |
| `.campus-portal-header` / mobile `.campus-nav-container` | `.tone-glass-bar` (`rgba(247,247,245,0.86)` + blur, solid fallback) | Scopes CSS glass strictly to sticky/fixed navigation chrome |
| `.campus-immersive` (`#0b1220` + `#0ea5e9` neon blue) | `[data-theme="dark"]` (`#111110` canvas, `#191918` stage, `#17785e` / `#1fd8a4` forest) | Unifies Focus Room with CareerSprout's warm neutral + sprout brand identity |
| `Particles.jsx` + `SpotlightCard.jsx` + `110px` watermark | Removed from Portal render tree (files retained or simplified without visual noise) | Respects Tone UI restraint and reduces main-thread canvas work |
| `font-weight: 700 / 800` across headings & buttons | `font-weight: 600` headings, `500` controls/labels, `400` body (`>= 12px` floor) | Enforces `TONE-004` / `TONE-005` bilingual typographic discipline |

## 3. Data Flow & Behavioral Compatibility

- **Zero Handler Changes**: All `onSubmit`, `onChange`, `revision.current` stale-response guards, `useUnsavedWork` blockers, `useMobileWorkspaceView` URL synchronization, `VoiceInput` / `VoiceReview` capture lifecycles, and Clerk `CampusClerkProvider` routing remain untouched.
- **Test Compatibility**: Vitest + Testing Library tests query by accessible role, label, text, `aria-pressed`, and `aria-current`. Keeping semantic HTML tags (`<form>`, `<button>`, `<label>`, `<input>`, `<textarea>`, `<select>`, `<details>/<summary>`, `<nav>`) and exact Chinese accessible labels preserves all existing behavior assertions.
- **Editorial A4 Print Isolation**: `src/shared/resume-editorial/EditorialBuilderSheet.css` owns print/A4 resume typography and must remain isolated from `.tone-app` chrome rules so exported A4 PDFs stay pixel-identical.

## 4. Rollout & Rollback Strategy

- **Phase 0 (Current Gate)**: Standalone HTML comparison prototype (`research/comparison-preview.html`) + real browser comparison screenshots (`research/screenshots/`). Zero edits to `frontend/`.
- **Phase 1–4 (Only After User Approval)**:
  1. Foundation tokens & `.tone-app` integration (`base.css`, `campus.css` variables).
  2. Anchor screens (`CampusApp.jsx` shell, `HomePage.jsx`, `ResumePage.jsx`).
  3. Batch rollout (`ProfilePage`, `JobsPage`, `InterviewPage`, `InterviewSessionPage`, `DiscoveryPage`, `HistoryPage`, `AuthPage`, `TeacherPage`, shared components).
  4. `tone-inspector.js` audit in Light & Dark (390px + 1440px) + full Vitest/lint/build verification.
- **Rollback**: Because Phase 0 lives strictly under `.trellis/tasks/12-15-tone-ui-campus-redesign/research/`, declining the redesign requires zero code revert; during Phase 1–4, CSS layer isolation allows per-page rollback via git.
