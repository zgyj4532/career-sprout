# Tone UI (v12.0 TN-BRAND-111) Alignment Research for CareerSprout Campus

## 1. Upstream Design System Evidence

- **Official Site**: `https://tonenote.chendahuang.com`
- **Source Repository**: `https://github.com/realchendahuang/tonenote` (`Tone UI`, `TN-BRAND-111`, v12.0.0)
- **Core Philosophy**: _“简约不简单，克制不放肆 —— Radix Sand · 纯墨单色与 OKLCH · Apple G² 连续圆角 · 浮层专属纯 CSS 玻璃”_

### Five Immutable Visual Redlines (`TONE-001` – `TONE-024`)

1. **90 / 9 / 1 Radix Sand × Pure Ink & OKLCH**:
   - **90% Warm Neutral Canvas**: Light `--tone-bg: #f7f7f5` lifting `--tone-bg-surface: #ffffff` cards and `--tone-bg-subtle: #f2f2ef` sidebars/recessed groups. Dark `--tone-bg: #111110` lifting `--tone-bg-surface: #191918` / `--tone-bg-elevated: #222220` with a `1px` top specular catchlight (`inset 0 1px 0 rgba(255, 255, 255, 0.055)`).
   - **9% Pure Ink Monochrome**: `--tone-ink: #1a1a17` (AAA `>= 16:1`), `--tone-ink-secondary: #383733`, `--tone-ink-muted: #504f4a`. Primary CTA uses Pure Ink monochrome (`--tone-primary: #1a1a17`, text `--tone-ink-on-primary: #fdfdfc`).
   - **1% Functional OKLCH Accent**: Official static preset `forest` (`accentHex: #1a7e64` Light / `#17785e` Dark, `--tone-accent-ink: #156f57` Light / `#1fd8a4` Dark, WCAG AA `4.99:1`–`10.27:1` verified) matches CareerSprout's sprout brand (`职芽`) while keeping green strictly to `<= 1%` functional indicators (focus rings, active status dot, readiness progress, AI diff tags).
2. **Typography & Copy Diet**:
   - Bilingual sans stack: `Instrument Sans` (display `>= 24px`) + `Inter v4.1 opsz` + metric-calibrated CJK (`Tone CJK Local` / `MiSans VF` / `PingFang SC` / `HarmonyOS Sans SC` / `Noto Sans CJK SC`) + `IBM Plex Mono` (code/paths/shortcuts only; UI counts and timers use sans `.tone-tabular`).
   - Locked `400 / 500 / 600` font weights (eliminates `700` / `800` visual bloat); hard `>= 12px` floor; zero ALL-CAPS tracked eyebrows, zero `01 ·` decorative prefixes, zero filler subtitles.
3. **Space Over Nested Borders & Apple G² Squircles**:
   - Eliminate border-in-border wireframe cards. Outer cards use `--tone-shadow-card` (`0 0 0 1px rgba(26,26,23,0.068)` shadow-border + subtle elevation); nested regions (e.g., AI Polish Studio, Saved Versions, Accordions) use borderless `--tone-bg-subtle` tonal fills.
   - Concentric radii ladder: `--tone-radius-xl: 22px`, `--tone-radius-lg: 16px`, `--tone-radius-md: 10px`, `--tone-radius-sm: 6px` with `--tone-corner-shape: superellipse(1.75)` and `R_inner = max(2px, R_outer - pad)`.
   - Pure CSS glass strictly restricted to floating overlays (`.tone-glass-bar` sticky top header / mobile bottom dock, `.tone-glass-floating` dialogs/menus, `.tone-glass-pill-active` active segmented thumb). Layout cards remain 100% opaque neutral.
4. **Pure CSS `@layer` Fit for `campus-local` Isolation**:
   - `.trellis/spec/frontend/directory-structure.md` mandates that `frontend/src/campus/` (`VITE_APP_PROFILE=campus-local`) use plain CSS without importing the dormant full app's Tailwind/PWA dependency graph.
   - Tone UI ships `@tone-ui/css` (`tone.css`, `@layer tone.tokens, tone.base, tone.components, tone.utilities`) + `/r/tone/base.json` (`tone-tokens.css`) + `/r/tone/themes/forest.json` (`tone-theme-forest.css`) + Unified DOM Contracts v1 (`contracts.json`) with zero remote font URLs and zero Tailwind runtime requirement. Note: always load `tone-tokens.css` before `tone.css` and `tone-theme-forest.css` after `tone.css`, as `packs/tone/tone.css` v12.0.0 omits the `:root {` wrapper around its inline token block at line 241 while `base.json`'s `tone-tokens.css` preserves the intact `@layer tone.tokens { :root { ... } }` declaration. Wrapping Campus shells in `.tone-app` gives native bare-HTML floor + `.tone-*` contract fidelity while preserving 100% build isolation.
5. **Tactile Physics & Accessibility**:
   - Double-ring `:focus-visible` (`--tone-shadow-focus`: `0 0 0 2px var(--tone-bg), 0 0 0 4px var(--tone-ring)`), `>= 44px` coarse touch targets, `prefers-reduced-motion` compliance, zero `transition-all`.

---

## 2. Diagnosis of Current CareerSprout Campus UI ("旧版")

| Dimension | Current Campus UI ("旧版") | Tone UI v12.0 Redesign ("新版") |
| --- | --- | --- |
| **Canvas & Surface** | Antique yellow parchment (`#f4efe6`) with repeating radial polka-dots + cream cards (`#fffaf3`) + thick `#d9d0c3` 1px borders | Crisp Radix Sand (`#f7f7f5`) + pure white paper (`#ffffff`) + borderless subtle wells (`#f2f2ef`) with optical shadow-borders |
| **Color Ratio** | ~18% saturated `#0f6e56` green across nav pills, primary buttons, badges, 5px left borders, hover fills | Strict **90 / 9 / 1**: 90% Sand neutrals, 9% Pure Ink (`#1a1a17`) primary CTAs & typography, 1% OKLCH Forest (`#1a7e64`) growth signals |
| **Interview Room / Dark Polarity** | Jarring slate-blue `#0b1220` canvas + neon `#0ea5e9` / `#6366f1` gradients unrelated to CareerSprout's warm identity | Cohesive Warm Obsidian (`#111110` -> `#191918` -> `#222220`) + `1px` top specular rim + OKLCH Forest (`#17785e` / `#1fd8a4`) |
| **Card Nesting** | Bordered `.campus-card` -> bordered `.resume-polish-box` -> bordered `.resume-mode-chip` + bordered `.resume-critique-box` + dashed action buttons | **Space Over Nested Borders**: single outer `.tone-card` shadow-border; inner AI workbench & list rows use tonal `--tone-bg-subtle` without nested borders |
| **Control Geometry** | `999px` pill buttons mixed with `6px`/`8px`/`10px`/`12px`/`16px`/`18px`/`24px` radii | Concentric Apple G² squircle ladder (`16px` cards, `10px` buttons & inputs, `6px` inner chips/badges, `9999px` status pills) |
| **Decorative Chrome** | Floating `Particles` canvas + hover `SpotlightCard` radial glow + oversized tilted SVG watermarks (`110px` rotated `-6deg`) | Quiet architectural precision: crisp `18px–20px` stroke icons, clean typographic hierarchy (`400/500/600` weights), zero decorative clutter |

---

## 3. Full Campus UI File Inventory (For Phase 2–3 Rollout After Approval)

1. **Foundation & Styles**:
   - `frontend/src/campus/base.css`
   - `frontend/src/campus/campus.css`
   - `frontend/src/campus/pages/ResumePage.css`
   - `frontend/src/campus/pages/JobsPage.css`
   - `frontend/src/campus/pages/InterviewPage.css`
   - `frontend/src/campus/pages/InterviewSessionPage.css`
   - `frontend/src/campus/art/WorkspaceHeading.css`
2. **Shell & Navigation**:
   - `frontend/src/campus/CampusApp.jsx` (Portal shell, Workspace sidebar/mobile dock shell, Interview room shell)
   - `frontend/src/campus/nav.js`
   - `frontend/src/campus/art/WorkspaceHeading.jsx`, `Decor.jsx`, `ProfileArt.jsx`
3. **Core Pages**:
   - `frontend/src/campus/pages/HomePage.jsx`
   - `frontend/src/campus/pages/ResumePage.jsx`
   - `frontend/src/campus/pages/ProfilePage.jsx`
   - `frontend/src/campus/pages/JobsPage.jsx`
   - `frontend/src/campus/pages/InterviewPage.jsx`
   - `frontend/src/campus/pages/InterviewSessionPage.jsx`
   - `frontend/src/campus/pages/DiscoveryPage.jsx`
   - `frontend/src/campus/pages/HistoryPage.jsx`
   - `frontend/src/campus/pages/AuthPage.jsx`
   - `frontend/src/campus/pages/TeacherPage.jsx`
   - `frontend/src/campus/pages/ClosedPage.jsx`
4. **Shared Campus Components**:
   - `Slogan.jsx`, `RequestError.jsx`, `ImportPanel.jsx`, `ImportConfirm.jsx`, `JobSelect.jsx`, `JobImageImport.jsx`, `GapView.jsx`, `SectionPolish.jsx`, `TargetResumes.jsx`, `ResumeTemplateShowcase.jsx`, `VoiceInput.jsx`, `VoiceReview.jsx`, `InterviewFeedback.jsx`, `DiscoveryReport.jsx`, `SharingControls.jsx`, `ClassMembership.jsx`, `TeacherClasses.jsx`, `TeacherCompressionReview.jsx`, `RouteLoadingBoundary.jsx`
