# Implementation Plan (Parent Program)

## Execution Sequence

1. **Execute Child Task 1 (`12-09-prune-unused-upstream-code`)**:
   - Start with `python ./.trellis/scripts/task.py start 12-09-prune-unused-upstream-code` (only after user approval of the Final Planning Summary).
   - Delete Tier-A dormant directories/files, clean the 5 registry files and package scripts, verify ≥ 50% net line reduction, and pass campus + preserved upstream tests, lint, and `384MiB` campus build.
   - Commit Child 1 work cleanly (upon user confirmation per Phase 3.4) or finish Child 1 verification before advancing.
2. **Execute Child Task 2 (`12-09-editorial-resume-template-showcase`)**:
   - Switch active task to `12-09-editorial-resume-template-showcase`.
   - Implement `frontend/src/shared/resume-editorial/`, campus `/resume` `模板与范例` view, and upstream `EditorialBuilder` gallery registration.
   - Run unit/behavior tests, ESLint, `384MiB` campus build, `360px–1440px` browser responsive checks, and single-page A4 PDF print verification.
3. **Parent Cross-Child Integration Check**:
   - Re-verify final `git ls-files` line reduction (`>= 50%`), bundle isolation, privacy redaction (excluding `resume-zgyj4532.html`), and cross-child acceptance criteria `XC1–XC5`.
