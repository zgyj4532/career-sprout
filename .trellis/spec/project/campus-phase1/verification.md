# 质量门与真实性

## 基线先行

运行前记录脚本、版本、HEAD、git 状态和环境依赖；关闭外部副作用后运行最小基线。对上游原有失败与本阶段新增失败分别记录。不能删失败测试、降 lint 严格度、忽略退出码或批量改依赖掩盖问题。

## 双层验收

A 工程与本地非 AI 功能：必须有实际执行证据。包括 Trellis 上下文有效、锁定依赖可装、Mongo/Redis 健康、前后端可启动/关闭、简历保存/编辑/重启持久化/中文导出、无关路由与 worker 停用、开发旁路边界、响应式布局与无配置错误反馈。

B 外部服务与真实交互：真实 Clerk 注册/登录、多账号资源隔离、LLM 生成/分析、简历驱动面试、真实录音转写与语音播报、历史记录。凭据与设备具备时必须测试；缺失时准确标 BLOCKED_EXTERNAL/NOT_RUN，不转为 PASS。

只有 PRD 必须项都满足且满足当前 Trellis 完成条件才完成/归档。A 通过而 B 阻塞时报告“本地基线可用，真实功能验收未完成”，任务保持合法未完成/待复核状态。

## 必测失败路径

缺少环境变量、无效 key、模型超时/限流、麦克风拒绝、空录音、过大/非法上传、Mongo 断连、Redis 不可达、5173/5002 被占用、正式模式未登录、错误 owner 访问、生产环境开启本地旁路、禁用业务直接访问 API。

关键路径无法验证时标明其影响，不把其他通过项抹掉；核心请求不允许无限 loading 或返回 200 假成功。

## 浏览器与文件证据

至少 360/390/768/1440 像素视口检查首页、简历表单、面试、反馈；截图注明模拟视口或实机。实际中文简历导出后查看文件和页面，不以 blob 非空代表无乱码/不裁切。初版优先一套 A4 模板与超长提示，不谎称严格满足 1/1.5 页限制。

浏览器工具不可用时明确标 NOT_RUN，不编造截图路径。保存证据前去除真实姓名、email、token 和个人材料；开发用合成数据须标为测试数据，不能算作课程的真人使用证据。

## 报告

每项记录命令、环境、时间、退出码、摘要和证据位置。状态为 PASS/FAIL/BLOCKED_EXTERNAL/NOT_RUN 的是报告状态，不擅自写成 Trellis 未支持的 task.status。输出 lint/build/tests/smoke 分项结果与现存缺陷；未完成项不得被总表“全绿”覆盖。

`.trellis/tasks/<task>/research/` 写研究；`.trellis/workspace/<developer>/` 写会话进展；规范中只沉淀稳定结论。不能只更新任务数量或 todo 然后宣布实现。

## CareerSprout cross-layer contracts (approved follow-on)

### 1. Scope / Trigger

The approved CareerSprout follow-on adds campus-authored jobs, private student material, consented teacher matching, target resume approval, explicit voice review and reserved Resend UI. These approved features supersede the historical Phase1 exclusions only; loopback identity, disabled workers, data preservation and truthful evidence remain required.

### 2. Signatures

- `GET/PUT /api/campus/me`: private CampusStudent extension composed with canonical UserProfile by authenticated UID. Canonical `studyStage` supports explicit empty string; do not force a year.
- `/api/campus/jobs`: authored CRUD, `/analyze`, `/:id/gap`; owner edits, published/own-draft reads.
- `/api/campus/me/resumes/:id/target`, `/me/targets/:id`, `/approve`: independent draft with sourceRevision, jobRevision, revision and approvedRevision.
- `/api/campus/me/sharing[/:teacherId]`, `/teacher/jobs/:id/candidates`, `/export`: student consent, verified teacher permission and current approved version all required.
- `useAudioCapture` drives actual MediaRecorder state; `VoiceInput` performs ASR and explicit adoption; interview answer submission is separate.

### 3. Contracts

New JSON success `{success:true,data}`; errors `{success:false,error,message,code,requestId,details?}`. `X-Request-ID` covers binary/error/limited responses; validation details contain only bounded known `{field,code}`, no submitted values. Existing resume/interview success envelopes stay compatible. New routes never trust client UID or teacher flags.

`CAMPUS_TEACHER_UIDS` is server-only, requires verified Clerk primary email; local bypass cannot be a teacher. `RESEND_API_KEY`/`RESEND_FROM`/`APP_PUBLIC_URL` are reserved and do not activate incomplete auth. `CAMPUS_LOG_DIR` points to private rotated JSONL, not a public path. Logs retain safe event/stage/class/code, never raw prompt/recording/token/URI.

PDF admission is process-wide single-flight, raw input capped before Markdown/HTML parsing. ASR admission happens before upload buffering; upload10MiB, decoded6MiB, duration180s, cancellation propagates to conversion/provider. ZIP max20 targets/25MiB, per-item and final permission/version recheck. Target edits, source changes or job changes invalidate approval.

Campus Vite uses configuration-time `@app-entry`/`@app-styles` aliases. Runtime conditional dynamic imports are insufficient to exclude the upstream template graph. Campus plain CSS and no Tailwind/PWA processing; noncampus entry retains them.

### 4. Validation & Error Matrix

| Condition | Observable result |
| --- | --- |
| Email integration reserved/unavailable |503 EMAIL_AUTH_NOT_CONFIGURED, no email/account/session side effects|
| Signed Clerk user directory outage |503 AUTH_UNAVAILABLE, never local fallback|
| Forged/unverified/local teacher |403 TEACHER_REQUIRED|
| Unknown skill/time |explicit unknown, not zero/failure|
| Stale source/job/target revision |409 SOURCE_CHANGED/JOB_CHANGED/REVISION_CONFLICT; no approved export|
| ASR/PDF already active |429 ASR_BUSY/PDF_BUSY, no unbounded queue|
| Too-long recording/resume |422 with bounded domain code, no truncation|
| Invalid/duplicate fields |400 VALIDATION_FAILED with known field/code details only|

### 5. Good / Base / Bad Cases

Good: new student leaves year/target unknown, records real course evidence, reviews AI changes before adoption. Base: no Resend keys shows a disabled honest email form while local loopback experience remains labelled. Bad: source/job changed during generation or approval cannot be exported under an old confirmation; a granted teacher must not receive another teacher's student material.

### 6. Tests Required

`npm run test:campus --prefix backend` covers isolated owner/consent/revision/atomic answer, blank-stage round trip, resource limits, error templates and unavailable auth. Frontend `npm test --prefix frontend -- src/campus --maxWorkers=1 --no-file-parallelism` covers late permission/unmount, explicit ASR adoption, stale session responses, unsaved empty-body edits and diagnostic redaction. Actual browser/PDF/model/ASR/ZIP smoke is additional proof; synthetic media/trusted test identities never count as real accounts/human microphone.

Profile-cache tests must isolate REDIS_URL before dotenv/app import and close owned cache clients in teardown. Never fix leaked test handles with force-exit or longer timeouts. Serial memory-contained systemd scopes may protect the workstation; retain observed heap-limit failures in reports.

### 7. Wrong vs Correct

Wrong: `onstop -> transcribe -> answer`, or `text changed -> accept late AI result`; correct: `onstart -> visible recording`, `onstop -> transcribe -> editable review -> explicit adoption/submission`, with generation/cancellation guards. Wrong: clean `.git`/rename database identifiers with product branding; correct: rename owned fork/worktree, preserve volume/database identity and keep recoverable history.


## Durable material import (2026-10-20)

### 1. Scope / Trigger

Applies to resume imports, screenshot jobs, ordinary profile edits, resume revisions and preparation recovery. These contracts do not enable scanned-PDF rendering, public recruitment ingestion, Resend identity issuance or automatic adoption.

### 2. Signatures

- `/api/campus/imports`: raw MIME upload; paginated owned list. `/:id` reads/discards; `/source` returns private original; `/continue`, `/confirm`, `/restore`, `/cache` are explicit POST actions.
- `/api/campus/jobs/images`: ordered multipart `images`, at most five PNG/JPEG/WEBP files totaling 10MiB. Owned list/read/source/continue/discard and `/saved {jobId}` retain originals after the private job is persisted. Received order is immutable; reorder/delete before upload.
- `PUT /api/resumes/:id`: mandatory `revision`; title-only writes rename, body writes never accept a title change. `contentRevision` changes only for content, not rename/score/PDF metadata.
- `GET/PUT /api/campus/me/interview-prep`: account-owned preparation, including jobRole/manualRole, resumeId, jobId, mode/count/text and savedJobTitle. `/jd?from=interview` is the UI return flow; `/jobs` is an API segment, not a page route.
- `CAMPUS_IMPORT_DIR`: optional private persistent source root; default `~/.career-sprout/imports`. Never expose it as a static public directory.

### 3. Contracts

Freeze reviewed content before writing. Persist an expiring lease, stable target IDs and real write state; inspect actual records on recovery rather than trusting an ID or completed flag. Mongo runs standalone: operations must recover without cross-collection transactions. A deleted resume or tombstone prevents resurrection. A deterministic preflight conflict is not an unknown partial save; retain an explicit recoverable review/discard path.

Originals, parsed blocks, structured results and before/after snapshots remain distinct. Ordinary editing retains date text/precision/current, fullText and otherMaterials. Status `summary` is not biography; biography uses `bio`. Unknown imported proficiency is null/absent, not level zero. Canonical education is owned by UserProfile; CampusStudent saves must not overwrite it with an imported subset.

Capacity admission uses one Mongo CAS quota document across users. Reserve before disk writes, retain owner-visible recovery metadata before reservation, account partial/source/result storage, remove retained bytes before releasing capacity. Per-user unfinished maximum10/80MiB; global500MiB. Saved originals still count as bytes. Uploading does not own the PDF/parse gate; only bounded worker work does. Kill and observe worker exit before releasing admission.

Model work uses one Luna call and at most one Sol validation fallback, durable pre-call/result checkpoints, no SDK automatic retries. Completed results are reused; uncertain upstream dispatch is not blindly repeated. Source content is data, not authorization. Vision-derived text remains unverified against the original image. PDF.js1.10 settings belong to `pdfjs.PDFJS`; disabling DOM font loading is necessary for headless operator inspection.

### 4. Validation & Error Matrix

| Condition | Required observable result |
| --- | --- |
| Wrong source owner |404, no source path or bytes|
| Stale resume revision |409, preserve newer title/body and client edits|
| Saved data but cache unavailable |saved true/cachePending true; retry cache only|
| Source changed after import |restore409, no overwrite of manual changes|
| Parser busy |source retained; explicit continue, no reupload|
| Model result unknown or validation budget exhausted |source retained; no automatic repeated calls|
| Incomplete PDF/DOCX image coverage |specific issues, never complete success|
| Unassessed imported skill |unknown in matching and UI; ordinary save roundtrips|

### 5. Good / Base / Bad Cases

Good: upload once, inspect results, decide only flagged uncertainty, save explicitly to a named destination and resume preparation. Base: no issues means no per-item approval checklist. Bad: status text in the resume biography; clearing education by saving an imported subset; marking failed HTTP saves editable while a frozen ledger exists; placing the mobile save bar under bottom navigation.

### 6. Tests Required

Campus command includes extraction, persistence, screenshot lifecycle and resume safety suites. Assertions cover source ownership, actual Mongo writes, crash/retry recognition, conflict recovery, tombstones/association exclusion, quota concurrency, null proficiency, source grounding and partial coverage. Browser proof must additionally cover initial empty import, mobile save visibility, parent editor locking during import mutation, source recovery, rename/delete another item, and screenshot-to-preparation navigation. Ten content groups in three formats are thirty files, not thirty independent resumes; model/parse/polish/full-flow/human checks remain separate.

### 7. Wrong vs Correct

Wrong: `parse -> {text} -> success:true`, a fabricated count, or a model assertion of correctness. Correct: bounded original extraction, field-to-source grounding, explicit uncertainty and a real persisted result. Wrong: local busy flag as idempotency. Correct: durable leases/frozen plans/CAS plus client busy state maintained through the final refresh.

Mongoose arrays are hydrated proxies: pass a `draft.toObject()` snapshot across parser IPC and model `structuredClone` checkpoints. Real API upload caught `DataCloneError` code25 that plain-object unit fixtures did not. Recovery of a persisted `received` model result must validate it without another provider call. `otherMaterials` is reconstructed from source leftovers by the server; never ask the model to concatenate it and then reject a safe result for noncontiguous quotations.

## Novice discovery and recoverable saves (2026-10-21)

### 1. Scope / Trigger

Applies when changing discovery/interview persistence, profile confirmation/private projections, score provenance, material save-and-continue, or erasure recovery. These cross-layer contracts retain the configured provider and existing single-writer deployment; they do not authorize publication, new grants, historical-score migration, or new authentication.

### 2. Signatures

- `POST /api/interview/discovery/start {questionCount?,language?}` starts without a resume, role, identity or profile write. A neutral first invitation is product copy; subsequent questions are generated from accepted answers using the configured provider.
- Existing `/:id/answer` persists discovery turns without scoring. `POST /:id/continue` generates and persists the next question separately. Canonical `GET /:id` is the reconciliation source after response loss. Turns are bounded at 20, discovery answers at 4,000 characters each and 40,000 total.
- `GET /api/interview/:id/profile-confirmation` returns `status,candidates,expected:{collegeStudent,major},frozen,steps,cachePending`. `POST` accepts `candidates:[{id,value,state?}],expected,resolutions?:{collegeStudent,major}`; each resolution is `keep|replace`. Removing a candidate skips it; viewing or choosing not to save makes no profile writes.
- Resume POST/PUT and job POST/PATCH accept `operationId` (8–100 alphanumeric/hyphen/underscore characters). Resume update still requires `revision`; job update requires `expectedUpdatedAt`. Owner-scoped recovery is `GET /api/resumes/save-operations/:operationId` or `GET /api/campus/jobs/save-operations/:operationId`.

### 3. Contracts

#### Sessions

- `purpose: discovery|interview`; absent legacy purpose means interview. Discovery never enters formal statistics, re-scoring, or numerical feedback. Empty discovery completion makes no model call and has empty summary/advice/candidates.
- `POST /:id/complete` records feedback under a session-scoped renewable five-minute lease. Concurrent generation reports `GENERATION_PENDING`; explicit retry after failure/expiry may regenerate, but completed requests return the recorded result. Before answer saving, continue, or deletion, expired generation is atomically cancelled and its old token removed; an abandoned worker cannot commit. Recovery reads never require a configured provider.
- Generated candidates retain `source.questionId` and literal source excerpts. Summary uses supported excerpts; advice requires source citations. Quoted/other-person identity and negated achievements cannot become the speaker's facts. Unsupported/ambiguous facts are omitted with `discovery.uncertainties`; ordinary first-person statements and direct answers to personal questions remain supported. Experience `state` distinguishes `idea`, `in_progress`, `completed`; user-reviewed edits are not falsely validated as original model quotations.

#### Profile confirmation and concurrent writers

- A unique owner/session ledger freezes edited candidates before target writes. Each target mutation atomically adds a permanent confirmation receipt with its field-CAS write; a crash before ledger checkpoint or later user edits cannot cause replay. A keep-existing decision also records its target receipt. A live confirmation retains process admission through the actual target write, even if its durable lease expires; takeover is for a stopped process, not an overlapping worker. Only unfinished targets resume. Pre-write conflict/capacity/validation failures with no target receipt release the ledger for editing; partial saves retain frozen candidates and refreshed conflict choices.
- `UserProfile.collegeStudentKnown` distinguishes explicit false from unknown legacy false. Legacy explicit true remains known; unknown projections are null. Empty `studyStage` never implies attendance. Major updates preserve all other education fields/entries. Ideas remain private profile material, are excluded from accomplished resume projections, and never add skill assessments or teacher grants.
- Ordinary campus profile writers send `expectedUpdatedAt` from each loaded target. Once discovery has written a target, blind legacy form writes reject rather than erase confirmed data. Import CAS includes confirmation receipts in addition to timestamps; discovery timestamps advance monotonically.
- Discovery-confirmed attendance/education paths carry server-owned `discoveryPrivateFields` atomically with confirmation. Foreign ordinary-deployment profile reads omit those paths (legacy receipts without field markers conservatively protect both), while owner reads retain them and unrelated public fields remain readable. Foreign reads bypass cache before lookup, preventing owner-cache or stale-public-projection leakage. Ordinary update/import schemas cannot clear these markers; no automatic publication flow is introduced.
- Confirmation validates prepared target values with the schema but executes target CAS through the native collection, preserving exact persisted BSON and `$exists:false` baselines. Mongoose document-array query casting adds defaults/subdocument IDs to legacy education and must not rewrite the comparison predicate. Keep native legacy fixtures and concurrent-update assertions; do not “repair” fixtures to conceal cast mismatches.

#### Scores, material saves and erasure

- New formal sessions use `scoreVersion: available-v1`. Per-answer `observations` marks real available dimensions. `scoring` stores `basis`, `dimensions` (score/null, observed/answered counts, original/effective weights, status), `overallScore`, mode and `comparisonKey`. True zero contributes; missing dimensions do not. Campus sends no expression measurements. Wording confidence is not voice/face confidence.
- Aggregate score is the original-weighted mean renormalized over observed dimensions; no dimensions yields null. Historical sessions lacking a version retain their old completion policy and stored results. Analytics excludes discovery and groups compatible version/mode/basis; mixed groups have no overall average.
- An operation binds its payload hash, deterministic target identity, atomic receipt and acknowledged resource version. Identical replay returns that exact acknowledgement, even after later edits. Unknown outcomes reconcile first; only explicit `SAVE_NOT_FOUND` permits replay of the same frozen request. `SAVE_PENDING`/`SAVE_UNKNOWN` are not permission to create again. Deleted resumes remain tombstoned. Validation/conflicts before a target commit do not permanently freeze an unsaved operation.
- Create, retry, initial-version creation and completion hold the same resume lock as deletion, with tombstone recheck inside that lock. Resume deletion redacts `frozen`/`result` save-operation snapshots and leaves only cancelled operation metadata; old operation IDs cannot resurrect erased material.
- Account-data erasure includes canonical CampusStudent, campus jobs/preparation and workflow ledgers. Changed workflow writers use account admission; erasure closes new admission, waits for admitted async work to settle, persists `deleting` plus a new epoch, then deletes/redacts data. Failed erasure remains blocked across restart but DELETE can explicitly resume. Success reopens admission for fresh onboarding, not replay of old cancelled operations. In-memory gates release only when all operations and pre-admission awaits settle.
- Account/resource admission uses the existing single-writer server-process deployment contract. Durable epoch, deleting state, target receipts and tombstones survive restart; this is not a claim of distributed multi-process transaction support. Gemini forwards maxOutputTokens/temperature and cancellation; formal completion honors the selected interview language regardless scoring version.

### 4. Validation & Error Matrix

| Condition | Observable result / recovery |
| --- | --- |
| Owned discovery session absent or belongs to another account |404 `INTERVIEW_NOT_FOUND`; no read/write/model call|
| Next-turn model fails, repeats a question, or cites unsupported source |502 `DISCOVERY_GENERATION_FAILED` / `DISCOVERY_REPEATED_QUESTION` / `DISCOVERY_UNGROUNDED`; accepted answers retained|
| Generation already admitted or progress changes before commit |409 `GENERATION_PENDING` / `INTERVIEW_CHANGED`; reconcile canonical session before retry|
| Confirmation before discovery completion |409 `DISCOVERY_NOT_READY`; no profile mutation|
| Current profile differs from reviewed target or capacity is exceeded |409 `PROFILE_CONFLICT` /422 `PROFILE_CAPACITY`; no overwrite/truncation; entirely unwritten ledger returns to review|
| Confirmation is active or reviewed candidates change after saving begins |409 `CONFIRMATION_PENDING` / `CONFIRMATION_FROZEN`; resume only unfinished frozen targets|
| Save operation ID is malformed or reused for different content |400 `INVALID_OPERATION_ID` /409 `OPERATION_CONFLICT`; no alternate create|
| Resume revision/job timestamp is stale |409 `REVISION_CONFLICT` / `JOB_CHANGED`; retain editor contents|
| Save is pending, ambiguous, or explicitly absent |409 `SAVE_PENDING` / `SAVE_UNKNOWN`; recovery404 `SAVE_NOT_FOUND` permits only same-operation replay|
| Resource deleted or completion ledger cancelled |409 `MATERIAL_DELETED` / `RESUME_DELETED` / `SAVE_CANCELLED`; never resurrect snapshots|
| Account erasure is active or invalidates an admitted request |409 `ACCOUNT_ERASING` / `ACCOUNT_DATA_CHANGED`; interrupted DELETE may resume; fresh onboarding only after successful erasure|

### 5. Good / Base / Bad Cases

- Good: a nonstudent describes an unstarted website idea; completion remains unscored, confirmation retains `idea`, and an edited interest saves once without publishing identity/education.
- Base: no accepted discovery answers yields empty summary/candidates without a model call; missing formal expression scores stay unavailable while real zero text scores contribute.
- Bad: a lost save response triggers a different create ID, a shortened excerpt removes “没有”, or a one-field confirmation exposes an older private field. These must retain/reconcile evidence rather than create, infer, or publish.

### 6. Tests Required

`test:campus` includes `noviceWorkflow.test.js`, `noviceRecovery.test.js`, and `noviceSafety.test.js`: available-zero/null scoring, legacy policy/identity, discovery exclusion, grounded subjects/ideas/negation, failed/concurrent/expired generation, target/ledger response loss, editable/partial/capacity confirmation, concurrent interests, keep-decision fencing, deletion/erasure races, operation-bound save replay, provider options, language and owner isolation. These controlled tests do not replace actual configured-model persistence proof, browser navigation, physical mobile or novice-student acceptance. Run integrated verification only after all implementers finish.

### 7. Wrong vs Correct

Wrong: `overall = sum(allDimensionScoresOrZero * weights)` or replay `POST` with a new operation ID after a timeout. Correct: normalize over observed dimension weights; read the owned save operation and replay only its frozen ID/payload after explicit `SAVE_NOT_FOUND`.

Wrong: `model.updateOne({education: legacyArray}, ...)` silently schema-casts the CAS baseline. Correct: validate the prepared after-values, then use native collection CAS with exact persisted BSON, owner and receipt guards. Never change the legacy fixture to make a cast predicate pass.

Wrong: treating lease expiry as permission for an overlapping worker, or taking a model substring as an affirmative fact. Correct: retain live write admission until settlement; expand excerpts to accepted supporting statements before subject/negation/state checks.

## DeepSeek provider, Bailian cloud OCR and multi-scenario resume polish (2026-11-24)

### 1. Scope / Trigger

Applies when changing default LLM provider selection (`aiProviders.js`), ASR provider fallback (`interviewService.js`), image/screenshot OCR extraction (`ocrService.js`, `imports.js`, `jobImages.js`), or campus resume AI polish modes (`schemas.js`, `campus/ai.js`, `targets.js`, `ResumePage.jsx`). Preserves the 2C2G container memory ceiling (`768m` backend limit) without adding Python/OpenCV/ONNX runtime dependencies.

### 2. Signatures

- `createAIProvider('deepseek', apiKey, modelName?, baseUrl?)` in `backend/src/config/aiProviders.js`: OpenAI-compatible adapter defaulting to `https://api.deepseek.com` and `deepseek-flash`; `resetDefaultProvider()` resets the cached server provider singleton for isolated tests.
- `extractImageText({ imageDataUrl, signal?, timeoutMs?, fetchImpl?, env? })` in `backend/src/campus/ocrService.js`: calls DashScope compatible `/chat/completions` (`QWEN_OCR_MODEL` default `qwen3.5-ocr`) using `DASHSCOPE_API_KEY` / `QWEN_API_KEY`.
- `POST /api/campus/resumes/polish`: accepts `{ sourceText, jobId?, mode?, jobRole?, jobDescription? }` where `mode` is `'general' | 'star_achievements' | 'project_compact' | 'hr_critique' | 'profile_summary' | 'quantify_value' | 'interview_questions' | 'layout_reorder'`.

### 3. Contracts

- **Model tiering & non-thinking JSON contract**: interactive chat/polish/discovery/interview and `PRIMARY_MODEL` in `importAi.js` default to `deepseek-flash`; single validation retry `RETRY_MODEL` defaults to `deepseek-v4-pro` (overridable via `DEEPSEEK_MODEL`, `DEEPSEEK_IMPORT_PRIMARY_MODEL`, `DEEPSEEK_IMPORT_RETRY_MODEL`). Because `api.deepseek.com` enables chain-of-thought reasoning (`reasoning_content`) by default on `deepseek-flash` / `deepseek-v4-pro` (which can burn 12,000+ `reasoning_tokens` and return empty `content: ""` on multi-experience resume grounding), `DeepSeekAdapter.generateContent` explicitly sends `thinking: { type: 'disabled' }` unless `options.thinking === true`, caps non-thinking `max_tokens` to `8192`, and sets `response_format: { type: 'json_object' }` when `options.jsonMode === true`.
- **Legacy resume revision baseline (`revisionOf`)**: `Resume` documents persisted before `revision` / `contentRevision` fields existed return `undefined` under `.lean()` while list/read routes expose `revision ?? 1`. Every CAS comparison and update planner (`planResumeUpdate`, `materialSave`, `/api/interview/start`, `/api/resumes/:id/download`, `resumeDelete`) must normalize via `revisionOf(doc)` (`doc?.revision ?? 1`) and `$set` missing baseline fields rather than comparing raw `doc.revision` or `$inc`ing a missing field from `0`.
- **Two-stage image import**: `DeepSeekAdapter` rejects direct `imageDataUrl`/`imageDataUrls` (`422 VISION_NOT_SUPPORTED`). Resume images (`imports.js`) and job screenshots (`jobImages.js`) first extract verbatim text via `ocrService`, persist `status: 'vision_unverified'` blocks with `VISION_UNVERIFIED` issues (reused on `continue` without re-billing OCR), and pass text-only blocks to DeepSeek for structured extraction and deterministic source grounding.
- **Qwen ASR decoupling**: when `DASHSCOPE_API_KEY` (or `QWEN_API_KEY`) is configured and the active text provider lacks native audio transcription (`deepseek` or `custom`) or `ASR_PROVIDER=qwen`, `transcribeAudio` routes to `transcribeWithQwen()`.
- **Multi-scenario polish safety**: default `mode: 'general'` preserves the `{ draft, changes, questions }` response shape. Every mode returning an adoptable `draft` passes `assertPolishGrounding(sourceText, draft)` (no invented numbers, no Arabic list indices `1. 2. 3.` absent from source, no strengthened participation/proficiency, no dropped negations). `project_compact` enforces at most 2 non-empty lines; `hr_critique` grounds non-empty `critiques[].excerpt` against `sourceText`; `interview_questions` returns `draft: ''` and up to 5 grounded `{ question, approach, sourceExcerpt }` items for read-only coaching display.

### 4. Validation & Error Matrix

| Condition | Observable result |
| --- | --- |
| `AI_PROVIDER=deepseek` without `DEEPSEEK_API_KEY` / `OPENAI_API_KEY` | `503 AI_KEY_MISSING` / `AI_UNAVAILABLE` |
| Direct image payload sent to `DeepSeekAdapter` | `422 VISION_NOT_SUPPORTED` |
| Image import without `DASHSCOPE_API_KEY` | Draft retained with `OCR_UNAVAILABLE`; recoverable via `continue` |
| Blank OCR text / >20,000 chars / OCR timeout | `NO_TEXT_LAYER` / `TEXT_TOO_LONG` / `OCR_TIMEOUT`; source retained |
| Polish draft invents numbers (including new `1. 2.` list numbers) or drops negations | `502 AI_UNGROUNDED`; editor text unchanged |
| Unknown `mode` on `/api/campus/resumes/polish` | `400 VALIDATION_FAILED` |

### 5. Good / Base / Bad Cases

- **Good**: PNG resume screenshot runs Bailian `qwen3.5-ocr` (~148 MiB RSS on Node 24), persists `vision_unverified` text, completes `deepseek-flash` structuring on first call, and flags `VISION_UNVERIFIED` for human review.
- **Base**: omitting `mode` on `/api/campus/resumes/polish` runs `'general'` and returns `{ draft, changes, questions }` compatible with `SectionPolish` and `TargetResumes`.
- **Bad**: asking a polish prompt for "3 bullet points" without forbidding Arabic numerals causes the LLM to emit `1. ... 2. ... 3.`, tripping `validateGrounding`'s number check when `1/2/3` are absent from `sourceText`.

### 6. Tests Required

- `backend/src/campus/__tests__/deepseekAndOcr.test.js` (included in `test:campus`): covers `DeepSeekAdapter` defaults and vision rejection, `ocrService` success/missing-key/empty/timeout paths, two-stage OCR -> DeepSeek resume & job screenshot grounding, and multi-mode polish grounding + read-only `interview_questions`.
- `backend/src/services/__tests__/transcription.test.js`: verifies `deepseek` text provider + `DASHSCOPE_API_KEY` routes to Qwen ASR.
- `frontend/src/campus/pages/__tests__/ResumePage.test.jsx`: verifies mode selection, ad-hoc JD forwarding, `profile_summary` prepend-to-top adoption, and read-only `interview_questions` rendering without an adoption button.

### 7. Wrong vs Correct

Wrong: sending `image_url` to DeepSeek, installing a 300MB Python/OpenCV OCR stack inside the `768m` backend container, or letting `interview_questions` populate `draft` so clicking adopt overwrites the student's resume with interview questions.
Correct: run stateless DashScope OCR first (`0` extra container RAM), ground DeepSeek JSON against the persisted OCR text, use `- ` bullets in polish prompts to avoid ungrounded numeral indices, and render `interview_questions` as a read-only panel with `draft: ''`.

## Scanned and mixed PDF offline rendering & per-page Bailian OCR (2026-12-12)

### 1. Scope / Trigger

Applies when changing PDF resume parsing (`importDocument.js`, `importLimits.js`), offline PDF-to-image page rendering (`pdfPageRenderer.js`, `pdfGenerator.js`), or multi-page resume import OCR checkpoint recovery (`imports.js`, `ImportPanel.jsx`, `ImportConfirm.jsx`, `api.js`). Supersedes the historical "scanned-PDF rendering not enabled" boundary while preserving the `768m` backend container RAM limit, zero external dependency/credential additions, and mandatory human verification of OCR-derived text.

### 2. Signatures

- `LIMITS.maxScannedPdfPages = 5` and `LIMITS.maxRenderedPagePixels = 4_000_000` in `backend/src/campus/importLimits.js`; `noteScannedPdfPages(count)` throws `SCANNED_PAGE_LIMIT` when `count > 5`.
- `renderPdfPagesToImages(filePath, pageNumbers, { signal?, timeoutMs?, maxPixels?, env?, onBlockedRequest? })` in `backend/src/campus/pdfPageRenderer.js`: acquires `tryAcquireHeavyWork()`, renders requested 1-based pages offline via headless Chromium + bundled `pdf.js v1.10.100` + packed `cmaps/*.bcmap` onto white-backed `<canvas>` (`<= maxPixels`), validates PNG headers via `imageHeaderFromBytes`, closes Chromium, releases `heavyWork`, and returns `{ busy: boolean, pages: Map<number, string> }`.
- `resolveBrowserExecutable(env?, platform?)` in `backend/src/services/pdfGenerator.js` (re-exported by `pdfPageRenderer.js`): resolves configured env paths, Linux `/usr/bin/chromium*`, and `win32` Chrome/Edge paths.
- `processDraft(draft, deps?)` and `mergePageOcrText(priorText, ocrText)` in `backend/src/campus/imports.js`.

### 3. Contracts

- **Hybrid page selection & bounded cap**: `parsePdf` keeps total pages `<= 30` (`PAGE_LIMIT`), classifies pages with sufficient body text as `status: 'read'`, and classifies both pure image/vector pages (`NO_TEXT_LAYER`) and sparse-header + image-body pages (`PDF_BODY_UNREAD`) as `status: 'partial'`. `parsePdf` rejects `partialCount > 5` with `SCANNED_PAGE_LIMIT` before launching any browser or spending OCR quota, and sets `needsVision: partialCount > 0` so 1–5 page scanned PDFs advance to Stage 2 instead of failing early.
- **Bundled `pdf.js v1.10.100` `Uint8Array` invariant**: `pdf-parse`'s bundled `pdf.js v1.10.100` reads `data.buffer` from byte offset `0` and throws `FormatError: bad XRef entry` on Node `Buffer` instances backed by shared slab pools (`byteOffset > 0` or `byteLength !== buffer.byteLength`, common for `<4KB` files or `Buffer.concat`). Always normalize with `Uint8Array.from(bytes)` before `pdfjs.getDocument({ data })`.
- **Offline SSRF-proof rendering & lock lifetime**: `renderPdfPagesToImages` enables `page.setRequestInterception(true)` and responds ONLY to `https://pdf-local.invalid/{index.html,pdf.js,pdf.worker.js,cmaps/*.bcmap}` (strict `/^[A-Za-z0-9._-]+\.bcmap$/`), aborting all other requests. Chromium MUST close and `releaseHeavyWork()` MUST run **before** dispatching network requests to DashScope `qwen3.5-ocr`, keeping peak RAM bounded (~186 MiB observed RSS) and avoiding holding the PDF export lock across upstream network latency.
- **Per-page durable OCR checkpointing & provenance**: `processDraft` renders only remaining `status === 'partial'` pages, calls `ocrService.extractImageText` sequentially, merges any missing `PDF_BODY_UNREAD` header lines via `mergePageOcrText`, replaces `NO_TEXT_LAYER` / `PDF_BODY_UNREAD` on that block with `VISION_UNVERIFIED`, and persists `draft.blocks` + `draft.issues` after **every page**. On `OCR_TIMEOUT` / `OCR_FAILED` / `OCR_UNAVAILABLE`, `POST /api/campus/imports/:id/continue` renders and bills ONLY remaining `partial` pages. Individual blank decorative pages (`NO_TEXT_LAYER` from OCR) mark that block `status: 'unreadable'` without aborting readable sibling pages; only an all-empty document after OCR throws terminal `NO_TEXT_LAYER`.

### 4. Validation & Error Matrix

| Condition | Observable result |
| --- | --- |
| PDF has `> 30` total pages | `failed` with terminal `PAGE_LIMIT` (`canContinue: false`) |
| PDF has `> 5` `partial` (scanned / image-body) pages | `failed` with terminal `SCANNED_PAGE_LIMIT` (`canContinue: false`), 0 render/OCR calls |
| `heavyWork` lock busy during render | `status: 'busy'`, `code: 'IMPORT_BUSY'`, `canContinue: true`, original retained |
| Chromium render fails or times out | `failed` with recoverable `PDF_RENDER_FAILED` / `PDF_RENDER_TIMEOUT` (`canContinue: true`) |
| Page N OCR fails/times out after pages `1..N-1` succeed | Pages `1..N-1` persisted as `vision_unverified`; `canContinue: true` retries from page N only |
| All pages empty even after OCR | `failed` with terminal `NO_TEXT_LAYER` (`canContinue: false`) |
| Combined text across read + OCR pages `> 20,000` chars | `failed` with terminal `TEXT_TOO_LONG` (`canContinue: false`) |

### 5. Good / Base / Bad Cases

- **Good**: 3-page mixed PDF (page 1 native text, page 2 header + image body, page 3 pure scan) skips page 1 during render/OCR, merges page 2 header with `qwen3.5-ocr` output, recovers page 3 after a transient timeout without re-billing page 2, grounds via DeepSeek, and requires `VISION_UNVERIFIED` review on pages 2–3.
- **Base**: 2-page native text PDF (`all blocks status === 'read'`) never launches Chromium or calls `qwen3.5-ocr`.
- **Bad**: Passing a Node `Buffer` directly to `pdfjs.getDocument({ data: buffer })` (`bad XRef entry`), keeping headless Chromium open while awaiting 45s DashScope HTTP calls, or silently marking OCR-derived PDF pages as `status: 'read'` without `VISION_UNVERIFIED`.

### 6. Tests Required

- `backend/src/campus/__tests__/scannedPdfImport.test.js` (registered in `test:campus`): 1–5 page `needsVision` vs `>5` page `SCANNED_PAGE_LIMIT`, real headless Chromium offline rendering (`<= maxPixels`, `heavyWork` lock contention & release, external URL blocking), 3-page mixed PDF per-page checkpointing + `continue` recovery without duplicate OCR billing, and all-blank terminal `NO_TEXT_LAYER`.
- `frontend/src/campus/components/__tests__/ImportPanel.test.jsx`: scanned PDF upload copy, `扫描识别文字，请核对原件` vs `图片识别文字，请核对原图` source labels, and `VISION_UNVERIFIED` review/skip gating.

### 7. Wrong vs Correct

Wrong: `pdfjs.getDocument({ data: nodeBuffer })`, holding `tryAcquireHeavyWork()` + open Chromium tabs during external DashScope OCR fetches, or re-running OCR on already-persisted `vision_unverified` pages during `/continue`.
Correct: convert `Uint8Array.from(bytes)` for bundled `pdf.js`, render only `status === 'partial'` pages offline under `setRequestInterception(true)` and close Chromium + `releaseHeavyWork()` immediately, then checkpoint each page's `vision_unverified` text + `VISION_UNVERIFIED` issue to MongoDB as OCR completes.


## Container umask 077 non-root readability and Alpine BusyBox asset retention (2026-12-22)

### 1. Scope / Trigger

Applies whenever modifying `backend/Dockerfile.campus`, `frontend/Dockerfile.campus`, `frontend/retain-career-sprout-assets.sh`, `deploy/career-sprout/compose.yml`, or off-host WSL release packaging and cleanup scripts.

### 2. Signatures

- `backend/Dockerfile.campus`: runs runtime process as `USER node` (`uid=1000`); copies `/app/{package.json,package-lock.json,.npmrc}` and `/app/src`.
- `frontend/Dockerfile.campus` + `/docker-entrypoint.d/50-retain-career-sprout-assets.sh`: master entrypoint runs as `root`, worker processes run as `nginx` (`uid=101`), persistent volume `career-sprout-production-frontend-assets` mounts at `/var/cache` (sharing parent mount with `/var/cache/nginx` temp buffers).

### 3. Contracts

- **`umask 077`-immune image trees**: Detached Git worktrees created under restrictive shell `umask 077` check out tracked files as mode `0600`. Docker `COPY` preserves host file modes and defaults ownership to `root:root`. Both campus Dockerfiles MUST normalize file readability (`0644` / `a+r`) and directory traversal (`0755` / `a+X`) inside the image without relying on `# syntax=docker/dockerfile:1.14` remote BuildKit frontends (`COPY --chown=node:node --chmod=0644` + `RUN chmod -R u=rwX,go=rX /app/src` on backend; `RUN chmod -R a+rX /usr/share/nginx/html/career-sprout /etc/nginx/conf.d/default.conf /etc/career-sprout` on frontend).
- **Alpine BusyBox `cp -nR` directory-merge pitfall**: In `nginx:1.28-alpine` (BusyBox `cp`), `cp -nR /src/assets/. /var/cache/career-sprout/assets/` checks whether the destination directory `.` already exists and, under `-n` (no-clobber), silently skips copying the entire directory (`0` files copied). `retain-career-sprout-assets.sh` MUST iterate entries (`for entry in /usr/share/nginx/html/career-sprout/assets/*; do [ -e "$entry" ] || continue; cp -nR "$entry" /var/cache/career-sprout/assets/; done`), set `umask 022`, and scope `chmod -R a+rX` strictly to `/var/cache/career-sprout` (with `chmod 0755 /var/cache`), NEVER recursively changing ownership/permissions of sibling `/var/cache/nginx` upload/proxy buffers.
- **Cross-engine image identity & safe tag cleanup**: WSL Docker 29+ (containerd image store) reports manifest digest as `.Id`, whereas `overlay2` graphdriver reports config JSON digest as `.Id`. Cross-host preflight equivalence MUST compare `Architecture`, `RootFS.Layers`, and `Config.{User,Entrypoint,Cmd,Labels}` rather than raw `.Id` strings. Cleanup MUST remove retired releases strictly via explicit `docker rmi <repo>:<tag>` (never `-f`, never by Image ID, never `docker system prune` or `down -v`) after verifying off-host `release-checksums-*.sha256` copies.

### 4. Validation & Error Matrix

| Condition | Observable result |
| --- | --- |
| `COPY package.json` from `umask 077` worktree without `--chown`/`--chmod` | Backend crash loop: `Cannot read package config /app/package.json: permission denied` under `USER node` |
| `frontend/public/speed.png` copied as `0600 root:root` | Nginx worker (`uid=101`) returns `403 Forbidden` on `/career-sprout/speed.png` |
| BusyBox `cp -nR src/. dst/` when `dst` already exists | `0` files retained in `/var/cache/career-sprout/assets`; previous-release lazy chunks return `404` after cutover |
| Recursive `chown`/`chmod` on entire `/var/cache` mount | Corrupts `/var/cache/nginx/{client_temp,proxy_temp}` write permissions for `uid=101` large uploads/ZIP exports |

### 5. Good / Base / Bad Cases

- **Good**: Build detached worktree under `umask 077`, verify `find ... \( -type d -not -perm -005 -o -type f -not -perm -004 \)` returns empty (capturing `find` exit status before testing emptiness), verify `su -s /bin/sh nginx` reads both `speed.png` and retained `/var/cache/career-sprout/assets/*` while writing `/var/cache/nginx/probe`.
- **Base**: Build script and remote unpack script set top-level `umask 022` (keeping `umask 077` inside private-secret subshells) and normalize bind-mounted `compose.yml`/`nginx.conf` (`0644`) and `mongo-init.sh` (`0755`).
- **Bad**: Piping `find ... | wc -l` (masking `find` traversal failures), using `cp -nR assets/. dst/` on Alpine BusyBox, or stopping Redis after `SAVE` while `frontend`/`backend` are still accepting live writes.

### 6. Tests Required

- Build-time non-root gate under `umask 077`: backend `uid=1000` loads `src/campusServer.js` module graph (`typeof startCampusServer === 'function'`); frontend `uid=101` reads `speed.png`, repairs simulated `0700`/`0600` legacy volume entries via `50-retain-career-sprout-assets.sh` (`>= 25` files present), and writes to `/var/cache/nginx`.
- Post-cutover HTTPS `GET` entity & MIME checks covering `/career-sprout` (308), HTML routes, current hashed JS/CSS, previous-release retained hashed JS **and** CSS, `/career-sprout/speed.png` (`image/png`), `/api/health` (`200`), and unauthenticated `/api/user-profiles/me` (`401`).
- Real-browser production acceptance (BrowserMCP / logged-in Clerk profile): intercept native `window.confirm` dialogs asynchronously via `pending.list()` + `pending.resolve(id, { choice: 'dismiss' | 'accept' })` (triggering the click promise without awaiting before resolving), use glob URL patterns (`waitForURL('**/path/**')`) across VM realms, wait for form-save state to settle (`expect(fileInput).toBeEnabled()`) before `setInputFiles` when parent dirty/busy locks gate child panels, and keep waived offline human/handset items explicitly marked `NOT_RUN` rather than converting viewport checks into `PASS`.

### 7. Wrong vs Correct

Wrong: `COPY package.json ./` without mode normalization, `cp -nR /usr/share/nginx/html/career-sprout/assets/. /var/cache/career-sprout/assets/` on Alpine BusyBox, or `docker rmi -f <image_id>` when reused `mongo`/`redis` tags share that Image ID.
Correct: `COPY --chown=node:node --chmod=0644 package.json package-lock.json .npmrc ./` + `RUN chmod -R u=rwX,go=rX /app/src`, per-entry `for entry in .../assets/*; do cp -nR "$entry" ...; done` + scoped `chmod -R a+rX /var/cache/career-sprout`, and explicit `docker rmi <repo>:<retired_tag>` without `-f`.


## Gzip-compressed diagnostic triage, low-memory projections, and multi-resume import confirmation (2026-12-23)

### 1. Scope / Trigger

Applies whenever changing `backend/src/utils/diagnostics.js`, `scripts/local/triage-logs.mjs`, `deploy/career-sprout/compose.yml`, `compose.local.yml`, `/api/health` Redis pooling (`campusServer.js`), list projections (`imports.js`, `importConfirm.js`, `growth.js`, `jobImages.js`, `routes/resume.js`, `materialSave.js`), discovery confirmation self-healing (`discoveryConfirmation.js`), or frontend 3-part foolproof error guidance (`frontend/src/campus/errorGuide.js`, `RequestError.jsx`, `ImportConfirm.jsx`).

### 2. Signatures

- `backend/src/utils/diagnostics.js`: `inferDiagnosticTriage(code, status)` -> `{ stage?, hint? }`; `memorySnapshot()` -> `{ rssMb, heapUsedMb }`; `noteRequestError(error, code)`; `flushDiagnostics()`; `resetDiagnosticsState()`. Env limits: `CAMPUS_LOG_SEGMENT_BYTES` (default `2097152`), `CAMPUS_LOG_MAX_FILES` (default `10`), `CAMPUS_LOG_MAX_BYTES` (default `20971520`), `CAMPUS_LOG_SYNC`, `CAMPUS_LOG_ENABLE_IN_TEST`.
- `npm run logs:triage` (`scripts/local/triage-logs.mjs`): reads `<CAMPUS_LOG_DIR>/*.jsonl` and `*.jsonl.*.gz`; supports `--dir <path>`, `--request <id-or-8char-prefix>`, `--code <CODE>`, `--errors`, `--limit <N>`, `--json`.
- `GET /api/resumes?summary=1`: returns `{ id, title, jobRole, revision, contentRevision, createdAt, lastModified, pdfUrl }` without hydrating `originalText`, `enhancedText`, or `customSections`.
- `POST /api/campus/imports/:id/confirm`: accepts optional `createNew?: boolean` alongside `resumeId?`, `resumeTitle?`, `result`, `decisions`, `skipIssues`.
- `closeHealthRedis()` in `backend/src/campusServer.js`: closes the pooled singleton `/api/health` `ioredis` client on server shutdown.

### 3. Contracts

- **Buffered `.gz` log rotation & disk budget**: `logEvent` tracks active directory, calendar day, and file byte count in memory (avoiding per-line `statSync`), flushes buffered chunks asynchronously (`flushStateSync` on `server.failed`, buffer threshold, or process exit; `await flushDiagnostics()` on shutdown), rotates segments exceeding `CAMPUS_LOG_SEGMENT_BYTES` or crossing midnight into `<name>.jsonl.<UTC-stamp-seq>.gz` (`mode: 0o600`), sweeps legacy `.1..3` plain segments into `.gz`, and prunes oldest `.gz` archives whenever archive count exceeds `CAMPUS_LOG_MAX_FILES` or active + `.gz` bytes exceed `CAMPUS_LOG_MAX_BYTES`. Both `compose.yml` and `compose.local.yml` enforce Docker `json-file` `max-size: "10m"`, `max-file: "5"`, `compress: "true"`.
- **Zero-PII maintainer triage metadata**: Failed (`status >= 400`) and slow (`durationMs >= 1000`) `request.completed` and `request.failed` events emit strictly whitelisted `{ code, errorClass, stage, hint, rssMb, heapUsedMb }` — never user prose, filenames, prompts, stack traces, or tokens.
- **Health socket lifecycle (`checkRedisHealth`)**: Pooled `healthRedisClient` disables background reconnect loops (`retryStrategy: null`), calls `healthRedisClient.stream?.unref?.()` on connect, and disconnects in `finally` when `NODE_ENV === 'test'` so `createCampusApp()` unit tests exit cleanly without dangling TCP handles.
- **Low-memory list & ledger projections**: `GET /api/campus/imports` omits `-blocks -modelState` and batches `CampusConfirmLedger.find({ draftId: { $in: ids }, userId })` in a single query (`ledgerLoaded: true`, zero N+1); `previewConfirmation` projects `.select('_id title').lean()` on `Resume`; `GET /api/campus/jobs/images` omits `-modelState`; `finishSave` unsets `frozen.{document,update,filter}` on completed `CampusSaveOperation` rows while preserving `frozen.{owner,receipt,create}` + `result` for idempotent `recoverSave` replay and throttles 7-day cleanup of terminal (`completed`/`cancelled`) operations without touching `CampusResumeTombstone`.
- **Multi-resume `createNew` & expired-ledger self-healing**: When a user already owns `>= 1` resumes, passing `createNew: true` freezes a deterministic new resume target (`stableImportId(draftId, 'resume')`) without mutating existing resumes or triggering `IMPORT_RESUME_REQUIRED` / `CONFIRM_CONFLICT`, while preserving `restoreImport` deletion and 0-resume concurrent-create conflict protection. Frontend `ImportConfirm` defaults 2+ resume accounts to `__new__` (`createNew: true`) while keeping 1-resume accounts defaulted to `resumeId`. In `discoveryConfirmation.js`, `confirmationView` self-heals expired non-completed ledgers to `status: 'completed'` once all considered target `confirmationReceipts` are persisted.
- **3-part plain-Chinese error card (`errorGuide.js` + `RequestError.jsx`)**: Every campus error presents ① plain-Chinese summary, ② reassurance that typed text / uploaded originals remain intact, and ③ concrete next step + primary retry & 8-char support code copy button, keeping technical JSON collapsed. Keep `errorGuide.js` separate from `api.js` so component tests mocking `../../api` with fixed export lists remain compatible.

### 4. Validation & Error Matrix

| Condition | Observable result |
| --- | --- |
| Log directory exceeds `CAMPUS_LOG_MAX_FILES` or `CAMPUS_LOG_MAX_BYTES` | Oldest `.jsonl.*.gz` pruned immediately; total bytes stay `<= CAMPUS_LOG_MAX_BYTES` |
| Account has `>= 2` resumes and confirms import with `createNew: true` | Creates 1 new resume idempotently; existing resumes untouched (`200`, `saved: true`) |
| Account has `>= 2` resumes and confirms without `resumeId` or `createNew` | `409 IMPORT_RESUME_REQUIRED` |
| Discovery confirmation ledger expired after all target receipts committed | `GET /api/interview/:id/profile-confirmation` self-heals ledger to `completed` and clears `confirmationPending` |
| `GET /api/resumes?summary=1` | `200` summary items without `originalText` / `enhancedText` / `customSections` |

### 5. Good / Base / Bad Cases

- **Good**: Freshman with 2 existing resumes opens import confirmation, sees `补充我的档案，并新建《...》` enabled by default (`createNew: true`), saves once without overwriting old resumes, or switches to an existing resume to fill blank fields only.
- **Base**: `NODE_ENV=test` runs suppress default `logs/` writes unless isolated `CAMPUS_LOG_DIR` + `CAMPUS_LOG_ENABLE_IN_TEST=true` are set; `/api/health` in `NODE_ENV=test` leaves zero open `ioredis` sockets.
- **Bad**: Pooling `new Redis(url)` in `campusServer.js` with default `retryStrategy` / ref'd socket in `NODE_ENV=test` (hanging `node --test`), importing new helpers from `../api` in `RequestError.jsx` (breaking fixed `vi.mock('../../api')` objects), or storing full `frozen.document` copies forever in completed `CampusSaveOperation` records.

### 6. Tests Required

- `backend/src/campus/__tests__/diagnosticsAndPerf.test.js`: `.gz` rotation + legacy `.1..3` compression + `CAMPUS_LOG_MAX_FILES` / `CAMPUS_LOG_MAX_BYTES` pruning + zero-PII redaction, `triage-logs.mjs` CLI across `.jsonl` + `.gz`, `?summary=1` lightweight resume list, multi-resume `createNew: true` idempotent confirmation, expired discovery ledger self-healing, and `CampusSaveOperation` post-completion payload slimming + replay.
- `frontend/src/campus/components/__tests__/ImportPanel.test.jsx`, `RequestError.test.jsx`, `ResumeTemplateShowcase.test.jsx`, and `frontend/src/campus/__tests__/api.test.js`.

### 7. Wrong vs Correct

Wrong: Calling `statSync` twice on every log line with fixed `.1..3` uncompressed files, forcing 2-resume users into a disabled `请先选择要更新的简历` trap without a new-resume option, or keeping an un-unref'd `ioredis` socket open across `createCampusApp()` tests.
Correct: Buffer writes in memory, rotate into `.gz` bounded by `CAMPUS_LOG_MAX_FILES` and `CAMPUS_LOG_MAX_BYTES`, support explicit `createNew: true` in `importConfirm.js` + `ImportConfirm.jsx`, and `.unref()` / tear down `/api/health` Redis sockets cleanly.
