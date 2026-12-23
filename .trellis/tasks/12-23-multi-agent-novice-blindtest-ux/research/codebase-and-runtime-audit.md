# Codebase, Backend Performance, Logging & UX Audit

## 1. Relevant Spec Files

- `.trellis/spec/frontend/index.md`
- `.trellis/spec/frontend/directory-structure.md`
- `.trellis/spec/frontend/component-guidelines.md`
- `.trellis/spec/frontend/state-management.md`
- `.trellis/spec/frontend/quality-guidelines.md`
- `.trellis/spec/frontend/type-safety.md`
- `.trellis/spec/project/campus-phase1/index.md`
- `.trellis/spec/project/campus-phase1/scope.md`
- `.trellis/spec/project/campus-phase1/wsl-local.md`
- `.trellis/spec/project/campus-phase1/verification.md`

## 2. Backend API Memory & Latency Hotspots (Exact File:Line Evidence)

1. **N+1 Ledger Queries & Unprojected Full Draft Hydration on `GET /api/campus/imports`** (`backend/src/campus/imports.js:84-116, 322-327`):
   - Called on every `HomePage` (`HomePage.jsx:17`), `ProfilePage`, and `ResumePage` mount.
   - `CampusImportDraft.find(filter)` omits `.lean()` and loads `blocks` (up to 20,000+ chars of parsed/OCR text per draft) and `modelState` (full LLM JSON checkpoints) for up to 20 drafts into V8 heap.
   - `draftView(draft, { detail: false })` runs 20 separate `CampusConfirmLedger.findOne` queries (`N+1`) plus sequential `countDocuments`.
   - **Optimization**: Parallelize `CampusImportDraft.find(filter).select('-blocks -modelState').lean()` + `countDocuments(filter)`, batch-fetch ledgers via `CampusConfirmLedger.find({ draftId: { $in: ids }, userId }).select('draftId status leaseUntil errorCode cachePending frozen.resumeId frozen.resumeTitle frozen.material.summary frozen.material.experiences frozen.material.skills').lean()`, and map by `String(draftId)`.

2. **Full-Body Resume Scans During Import Preview (`importDestinations` / `previewConfirmation`)** (`backend/src/campus/importConfirm.js:33-50`):
   - `previewConfirmation(draft)` calls `importDestinations(uid)` which executes `Resume.find({ userId: uid, deleting: { $ne: true } }).lean()`, loading every resume's 20KB+ `originalText`, `enhancedText`, `customSections`, and `saveReceipts`, only to extract `{ id, title }` for `resumeChoices`.
   - **Optimization**: Use `.select('_id title').sort({ lastModified: -1 }).lean()` in `previewConfirmation`, loading full target documents only inside `freeze()` when committing a confirmation.

3. **Sequential Queries & Receipt Array Bloat on High-Frequency Routes**:
   - `ownMaterial()` (`backend/src/campus/growth.js:28-38`): awaits `readFreshProfile(user.uid)` and `CampusStudent.findOne({ uid: user.uid }).lean()` sequentially instead of `Promise.all`, and loads unbounded `confirmationReceipts`.
   - `GET /api/campus/jobs` (`backend/src/campus/growth.js:58-63`): runs `find` and `countDocuments` sequentially and transfers `saveReceipts` from MongoDB to Node before deleting it in `resourceJson`.
   - `GET /api/resumes` (`backend/src/routes/resume.js:64-83`): runs `countDocuments` and `find` sequentially; also lacks an opt-in lightweight summary projection (`?summary=1` excluding `originalText`, `enhancedText`, `customSections`, `saveReceipts`) for callers like `HomePage.jsx` that only need `id`, `title`, `jobRole`, `revision`, `lastModified`.
   - `GET /api/campus/jobs/images` (`backend/src/campus/jobImages.js:141-145`): omits `.lean()` and loads `modelState` on list queries.

4. **Per-Healthcheck TCP/Redis Client Allocation Churn** (`backend/src/campusServer.js:38-55, 86-100`):
   - Production Docker healthcheck runs `/api/health` every 15s (`deploy/career-sprout/compose.yml:45-49`).
   - `checkRedisHealth()` allocates a brand-new `new Redis(url)` instance, connects, authenticates, pings, and disconnects on every call, while `checkDBHealth()` and `checkRedisHealth()` execute sequentially.
   - **Optimization**: Maintain a reusable lazy health-check Redis client (resetting on URL change and closing cleanly on server shutdown) and run DB + Redis health checks via `Promise.all`.

5. **Save-Operation Ledger Payload Retention** (`backend/src/campus/materialSave.js:76-82, 107-159`):
   - `CampusSaveOperation` retains full `frozen.document` (complete resume/job text duplicate) indefinitely even after `status: 'completed'`, and never prunes expired historical completed/cancelled ledgers beyond a bounded window.
   - **Optimization**: Once `status: 'completed'` is committed (leaving `result` intact for idempotent replay and `saveReceipts` on the target document), strip duplicate `frozen.document` internal fields not needed by `recoverSave` (keeping `frozen.owner` and `frozen.receipt`), and opportunistically prune old completed/cancelled `CampusSaveOperation` documents older than 7 days (never touching `CampusResumeTombstone`).

## 3. Confirmation State Machine Improvements

1. **Import Confirmation Multi-Resume Trap** (`backend/src/campus/importConfirm.js:110-120`, `frontend/src/campus/components/ImportConfirm.jsx:27-29, 73`):
   - Currently, if a student has 2+ saved resumes, `ImportConfirm` forces `targetMissing = choices.length > 0 && !resumeId` and `importConfirm.js:116` throws `409 IMPORT_RESUME_REQUIRED` (`请选择这次要补充的简历，不会另建一份`), making it impossible to import a file as a **new standalone resume** once any resume exists, and leaving the primary confirm button disabled until the user guesses why!
   - **Improvement**: Support explicit `createNew: true` (and UI option `新建一份独立简历` alongside existing resumes, with smart default selection so the button is never mysteriously disabled) while keeping existing supplement-only behavior when an existing resume is chosen.

2. **Transparent Receipt-Based Self-Healing on Ambiguous / Interrupted Confirmations** (`backend/src/campus/discoveryConfirmation.js:27-35`, `backend/src/campus/imports.js:84-116`, `frontend/src/campus/saveOperation.js`):
   - If a network hiccup occurs after target receipts were already committed (`current.profile.confirmationReceipts` & `current.student.confirmationReceipts` both contain `receipt`), `confirmationView` still returns `status: 'saving'` / `partial` until another `POST` is manually triggered.
   - **Improvement**: Reconcile already-satisfied receipts deterministically and present a single plain-Chinese auto-recovery CTA (`一键同步保存状态` / automatic safe read reconciliation) without re-running mutations or violating CAS/idempotency contracts.

## 4. Logging, Faster Maintainer Triage & Disk-Bloat Compression

1. **Application Log Engine (`backend/src/utils/diagnostics.js`)**:
   - Currently performs synchronous `mkdirSync` + double `statSync` + `appendFileSync` on every `logEvent`, rotates uncompressed `.1`..`.3` files at 2MB, and omits `code`, `stage`, `hint`, `rssMb`, and `heapUsedMb` on `request.completed` / `request.failed`.
   - **Improvement**:
     - Track active log directory/file metadata in memory and buffer writes asynchronously (`fs.promises` / stream queue) with synchronous flush on fatal error / `SIGINT` / `SIGTERM` / rotation boundary.
     - Compress rotated `.jsonl` segments with `node:zlib` (`gzipSync` / streaming gzip -> `backend.jsonl.<timestamp-or-index>.gz`, ~90% size reduction), clean up legacy uncompressed `.1..3` files, and enforce both `CAMPUS_LOG_MAX_FILES` (default `10`) and `CAMPUS_LOG_MAX_TOTAL_BYTES` (default `20 MiB`) caps.
     - Enrich safe structured metadata (strictly allowlisted, zero PII / zero prompt or resume text): `code`, `stage`, `hint`, `errorClass`, `rssMb`, `heapUsedMb`, `slow: true` (when `durationMs >= 1000`).
     - Provide `scripts/local/triage-logs.mjs` (`npm run logs:triage`) supporting `--request-id <id>`, `--errors`, and transparent reading of both `.jsonl` and `.gz` archives.

2. **Container Stdout Log Bloat Prevention (`deploy/career-sprout/compose.yml` & `compose.local.yml`)**:
   - Currently `deploy/career-sprout/compose.yml` defines no `logging:` section on `backend`, `frontend`, `mongo`, or `redis`, allowing Docker's `json-file` driver to grow unboundedly on disk.
   - **Improvement**: Add bounded `logging: { driver: "json-file", options: { "max-size": "10m", "max-file": "5", "compress": "true" } }` to all services.

## 5. Five-Agent Connectivity Probe Results (2026-12-23)

1. **`agy:gemini`**: `C:\Users\ll\AppData\Local\agy\bin\agy.EXE --disable-slash-commands --model gemini-4-neon-medium -p "..."` — **READY (`rc=0`, `out=READY`)**.
2. **`omp:gpt`**: `C:\Users\ll\.bun\bin\omp.exe -p --no-session --model custom/gpt-6.2-sol` (and `custom/gpt-6.3-astra`) — **READY (`rc=0`)**.
3. **`omp:deepseek`**: `C:\Users\ll\.bun\bin\omp.exe -p --no-session --model deepseek/deepseek-v4-flash-vision-exp` (and `deepseek/deepseek-v4-pro`) — **READY (`rc=0`)**.
4. **`omp:grok`**: `C:\Users\ll\.bun\bin\omp.exe -p --no-session --model grok/grok-4.7` — **READY (`rc=0`)**.
5. **`claude`**:
   - External `claude.exe` (`v2.1.348`): blocked by `~/.claude/settings.json` gateway 403 on `/v1/messages`.
   - **Resolved Decision (`agy` built-in Claude Opus 5.5)**: `C:\Users\ll\AppData\Local\agy\bin\agy.EXE --disable-slash-commands --model claude-opus-5-5-medium -p "..."` — **READY (`rc=0`, `out=READY`)**.

## 6. Foolproof Student Error & Novice UX Baseline

1. **Swallowed Non-`/api/campus/` Safe Messages & Cryptic Copy** (`frontend/src/campus/api.js:64-106, 150-155`, `RequestError.jsx`, `validation.js`):
   - `api.js:152` ignores server `safeMessage` for `/api/resumes/*`, `/api/interview/*`, and `/api/user-profiles/*` whenever `code` is missing from `RECOVERY_MESSAGES`.
   - Technical jargon remains in student-facing views: e.g., `REVISION_CONFLICT` ("正文没有写回标题"), `ScoreBasis` ("有效维度评分 · 有效权重 / 归一化权重"), `JobsPage` ("录入身份（不授予权限）", "依据原文"), `ResumePage` ("版本 1", 8 simultaneous AI polish mode chips upfront).
   - These hypotheses will be validated and expanded via actual blind-testing across the 5 target agents acting as freshmen/sophomores without prior PRD exposure.
