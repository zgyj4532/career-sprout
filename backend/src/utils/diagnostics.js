import { randomUUID } from 'node:crypto';
import { AsyncLocalStorage } from 'node:async_hooks';
import {
  appendFileSync,
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  renameSync,
  statSync,
  unlinkSync,
  writeFileSync,
} from 'node:fs';
import { appendFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import { gzip as gzipCallback, gzipSync } from 'node:zlib';
import { safeValidationDetails } from '../middleware/validate.js';

const gzipAsync = promisify(gzipCallback);
const context = new AsyncLocalStorage();
const defaultDirectory = fileURLToPath(new URL('../../../logs/', import.meta.url));
const textFields = new Set(['requestId', 'method', 'route', 'code', 'provider', 'state', 'stage', 'errorClass', 'hint']);
const numberFields = new Set(['status', 'durationMs', 'bytes', 'count', 'attempt', 'revision', 'rssMb', 'heapUsedMb']);

const DEFAULT_SEGMENT_BYTES = 2 * 1024 * 1024;
const DEFAULT_MAX_FILES = 10;
const DEFAULT_MAX_TOTAL_BYTES = 20 * 1024 * 1024;
const MAX_BUFFER_BYTES = 64 * 1024;

const TRIAGE_BY_CODE = {
  AI_KEY_MISSING: ['ai_provider', 'check_ai_provider_env_keys'],
  AI_UNAVAILABLE: ['ai_provider', 'check_ai_provider_connectivity'],
  AI_UNGROUNDED: ['ai_grounding', 'model_output_diverged_from_source_facts'],
  DISCOVERY_UNGROUNDED: ['ai_grounding', 'discovery_output_ungrounded_against_turns'],
  DISCOVERY_GENERATION_FAILED: ['ai_provider', 'check_ai_provider_response_or_retry'],
  DISCOVERY_REPEATED_QUESTION: ['ai_grounding', 'model_repeated_question_retry_safe'],
  PDF_COMPRESSION_UNGROUNDED: ['ai_grounding', 'compression_dropped_headers_or_order'],
  PDF_COMPRESSION_UNAVAILABLE: ['ai_provider', 'check_ai_provider_for_pdf_compression'],
  PDF_COMPRESSION_TIMEOUT: ['ai_provider', 'pdf_compression_model_timed_out'],
  OCR_UNAVAILABLE: ['ocr', 'check_dashscope_or_qwen_api_key'],
  OCR_TIMEOUT: ['ocr', 'check_dashscope_latency_continue_recovers'],
  OCR_FAILED: ['ocr', 'inspect_ocr_upstream_status_continue_recovers'],
  PDF_RENDER_TIMEOUT: ['pdf_render', 'check_headless_chromium_cpu_and_ram'],
  PDF_RENDER_FAILED: ['pdf_render', 'check_chromium_binary_or_corrupt_pdf'],
  PDF_BUSY: ['admission_gate', 'single_flight_pdf_gate_active'],
  IMPORT_BUSY: ['admission_gate', 'single_flight_import_gate_active'],
  IMPORT_PROCESSING: ['admission_gate', 'job_image_import_lease_active'],
  IMPORT_SAVE_BUSY: ['admission_gate', 'owner_import_save_lock_active'],
  ASR_BUSY: ['admission_gate', 'single_flight_asr_gate_active'],
  EXPORT_BUSY: ['admission_gate', 'single_flight_zip_export_active'],
  DATABASE_UNAVAILABLE: ['database', 'check_mongodb_service_and_uri'],
  DATABASE_AUTH_FAILED: ['database', 'check_mongodb_credentials'],
  DATABASE_FORBIDDEN: ['database', 'check_mongodb_role_permissions'],
  AUTH_UNAVAILABLE: ['auth', 'check_clerk_secret_and_directory_reachability'],
  EMAIL_AUTH_NOT_CONFIGURED: ['auth', 'resend_reserved_use_clerk_auth'],
  TEACHER_REQUIRED: ['authorization', 'check_verified_email_and_campus_teacher_uids'],
  JOB_OWNER_REQUIRED: ['authorization', 'non_owner_attempted_job_mutation'],
  REVISION_CONFLICT: ['cas_conflict', 'client_has_stale_resume_revision'],
  JOB_CHANGED: ['cas_conflict', 'client_has_stale_job_timestamp'],
  PROFILE_CONFLICT: ['cas_conflict', 'concurrent_profile_edit_requires_choice'],
  PROFILE_CHANGED: ['cas_conflict', 'refresh_canonical_profile_before_save'],
  SOURCE_CHANGED: ['cas_conflict', 'source_resume_updated_reconfirm_target'],
  CONFIRM_CONFLICT: ['cas_conflict', 'destination_changed_during_import_confirm'],
  RESTORE_CONFLICT: ['cas_conflict', 'manual_edits_after_import_blocked_restore'],
  CONFIRMATION_PENDING: ['state_recovery', 'confirmation_lease_active_reconcile_later'],
  CONFIRMATION_FROZEN: ['state_recovery', 'frozen_ledger_exists_finish_current_save'],
  SAVE_PENDING: ['state_recovery', 'material_save_lease_active'],
  SAVE_UNKNOWN: ['state_recovery', 'reconcile_save_operation_receipt'],
  GENERATION_PENDING: ['state_recovery', 'interview_generation_lease_active'],
  VALIDATION_FAILED: ['validation', 'inspect_validation_field_codes'],
  INVALID_ID: ['validation', 'malformed_object_id_parameter'],
  INVALID_PAGINATION: ['validation', 'out_of_range_page_or_limit'],
  INVALID_OPERATION_ID: ['validation', 'malformed_save_operation_id'],
  CANDIDATE_INVALID: ['validation', 'invalid_discovery_confirmation_candidate'],
  SCANNED_PAGE_LIMIT: ['capacity_limit', 'pdf_exceeds_5_scanned_pages_cap'],
  PAGE_LIMIT: ['capacity_limit', 'pdf_exceeds_30_total_pages_cap'],
  FILE_TOO_LARGE: ['capacity_limit', 'upload_exceeds_10mb_cap'],
  IMPORT_TOO_LARGE: ['capacity_limit', 'screenshot_batch_exceeds_10mb_cap'],
  TEXT_TOO_LONG: ['capacity_limit', 'extracted_text_exceeds_20000_chars'],
  RESUME_TOO_LONG: ['capacity_limit', 'rendered_pdf_exceeds_1_5_a4_pages'],
  DISCOVERY_LIMIT: ['capacity_limit', 'discovery_turn_or_total_char_cap_reached'],
  PROFILE_CAPACITY: ['capacity_limit', 'profile_array_capacity_cap_reached'],
  GLOBAL_FULL: ['capacity_limit', 'global_import_staging_quota_full'],
  USER_DRAFT_LIMIT: ['capacity_limit', 'per_user_unfinished_import_count_cap'],
  USER_BYTE_LIMIT: ['capacity_limit', 'per_user_import_staging_bytes_cap'],
  RATE_LIMITED: ['rate_limit', 'ip_or_route_rate_limit_triggered'],
};

export function inferDiagnosticTriage(code, status = 0) {
  if (typeof code === 'string' && Object.hasOwn(TRIAGE_BY_CODE, code)) {
    const [stage, hint] = TRIAGE_BY_CODE[code];
    return { stage, hint };
  }
  if (typeof code === 'string' && code.startsWith('ASR_')) {
    return { stage: 'asr', hint: 'check_audio_capture_ffmpeg_or_qwen_asr' };
  }
  if (status >= 500) return { stage: 'server', hint: 'inspect_error_class_and_upstream_dependencies' };
  if (status === 401 || status === 403) return { stage: 'auth', hint: 'verify_session_token_or_account_role' };
  if (status === 404) return { stage: 'routing', hint: 'resource_not_found_or_campus_disabled' };
  if (status === 429) return { stage: 'rate_limit', hint: 'retry_after_cooldown_or_gate_release' };
  if (status >= 400) return { stage: 'request', hint: 'check_request_code_and_client_inputs' };
  return {};
}

export function memorySnapshot() {
  const usage = process.memoryUsage();
  return {
    rssMb: Math.round((usage.rss / (1024 * 1024)) * 10) / 10,
    heapUsedMb: Math.round((usage.heapUsed / (1024 * 1024)) * 10) / 10,
  };
}

export function safeMetadata(metadata = {}) {
  const result = {};
  for (const [key, value] of Object.entries(metadata)) {
    if (numberFields.has(key) && Number.isFinite(value)) result[key] = value;
    if (textFields.has(key) && typeof value === 'string' && /^[a-zA-Z0-9_./:* -]{1,120}$/.test(value)) result[key] = value;
  }
  return result;
}

export function safeErrorMetadata(error) {
  const names = new Set(['Error', 'TypeError', 'SyntaxError', 'ValidationError', 'TimeoutError', 'ProtocolError', 'TargetCloseError', 'AbortError', 'MongoServerError', 'MongoServerSelectionError', 'MongoNetworkError', 'MongoNetworkTimeoutError', 'APIConnectionError', 'APIConnectionTimeoutError']);
  const codes = new Set(['EADDRINUSE', 'EACCES', 'ENOENT', 'ECONNREFUSED', 'ECONNRESET', 'ENOTFOUND', 'EAI_AGAIN', 'ETIMEDOUT', 'CAMPUS_STARTUP_REFUSED']);
  const cause = error?.cause;
  const code = codes.has(error?.code) ? error.code : codes.has(cause?.code) ? cause.code : error?.code === 18 ? 'DATABASE_AUTH_FAILED' : error?.code === 13 ? 'DATABASE_FORBIDDEN' : 'INTERNAL';
  const errorClass = names.has(error?.name) ? error.name : 'Error';
  return { state: errorClass, code };
}

export function withDiagnosticContext(requestId, callback) {
  return context.run({ requestId }, callback);
}

// Per-file state avoids double statSync/mkdirSync syscalls on every log line
// while keeping rotation, gzip compression, and disk-budget pruning bounded.
const fileStates = new Map();
const ensuredDirs = new Set();
let rotationSeq = 0;
let pendingChain = Promise.resolve();

function logLimits() {
  const segmentBytes = Math.max(1024, Number(process.env.CAMPUS_LOG_SEGMENT_BYTES) || DEFAULT_SEGMENT_BYTES);
  const maxFiles = Math.max(1, Number(process.env.CAMPUS_LOG_MAX_FILES) || DEFAULT_MAX_FILES);
  const maxTotalBytes = Math.max(16 * 1024, Number(process.env.CAMPUS_LOG_MAX_BYTES) || DEFAULT_MAX_TOTAL_BYTES);
  return { segmentBytes, maxFiles, maxTotalBytes };
}

function activeLogPath() {
  const directory = process.env.CAMPUS_LOG_DIR || defaultDirectory;
  const filename = process.env.CAMPUS_LOG_FILE === 'runtime' ? 'runtime.jsonl' : 'backend.jsonl';
  return { directory, filename, file: path.join(directory, filename) };
}

function getOrInitState(directory, filename, file) {
  if (!ensuredDirs.has(directory)) {
    mkdirSync(directory, { recursive: true, mode: 0o700 });
    ensuredDirs.add(directory);
  }
  let state = fileStates.get(file);
  if (!state) {
    let size = 0;
    let day = new Date().toDateString();
    if (existsSync(file)) {
      const stat = statSync(file);
      size = stat.size;
      day = new Date(stat.mtimeMs).toDateString();
    }
    state = { directory, filename, file, size, day, buffer: '', bufferBytes: 0, flushScheduled: false, legacySwept: false };
    fileStates.set(file, state);
  }
  return state;
}

function stampTag() {
  const iso = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+Z$/, 'Z');
  rotationSeq = (rotationSeq + 1) % 100000;
  return `${iso}-${String(rotationSeq).padStart(5, '0')}`;
}

function sweepLegacyPlainSegmentsSync(directory, filename) {
  for (const suffix of ['1', '2', '3']) {
    const legacy = path.join(directory, `${filename}.${suffix}`);
    if (!existsSync(legacy)) continue;
    try {
      const raw = readFileSync(legacy);
      if (raw.length > 0) {
        const gzPath = path.join(directory, `${filename}.legacy-${suffix}-${stampTag()}.gz`);
        writeFileSync(gzPath, gzipSync(raw, { level: 6 }), { mode: 0o600 });
      }
      unlinkSync(legacy);
    } catch { /* Best-effort cleanup of pre-compression segments. */ }
  }
}

function pruneArchivesSync(directory, filename, activeSize) {
  const { maxFiles, maxTotalBytes } = logLimits();
  const prefix = `${filename}.`;
  let entries;
  try {
    entries = readdirSync(directory);
  } catch {
    return;
  }
  const archives = [];
  for (const name of entries) {
    if (!name.startsWith(prefix) || !name.endsWith('.gz')) continue;
    const full = path.join(directory, name);
    try {
      const st = statSync(full);
      archives.push({ full, name, size: st.size, mtimeMs: st.mtimeMs });
    } catch { /* Ignore concurrently removed archive. */ }
  }
  // Newest first (mtime desc, then lexical desc for same-millisecond stamps)
  archives.sort((a, b) => (b.mtimeMs - a.mtimeMs) || b.name.localeCompare(a.name));
  let totalBytes = Math.max(0, activeSize);
  for (let index = 0; index < archives.length; index += 1) {
    const item = archives[index];
    if (index >= maxFiles || totalBytes + item.size > maxTotalBytes) {
      try { unlinkSync(item.full); } catch { /* Ignore already deleted file. */ }
    } else {
      totalBytes += item.size;
    }
  }
}

async function compressRotatingSegment(stagingPath, directory, filename, state) {
  try {
    if (!existsSync(stagingPath)) return;
    const raw = readFileSync(stagingPath);
    if (raw.length > 0) {
      const compressed = await gzipAsync(raw, { level: 6 });
      const gzPath = path.join(directory, `${filename}.${stampTag()}.gz`);
      writeFileSync(gzPath, compressed, { mode: 0o600 });
    }
    unlinkSync(stagingPath);
  } catch {
    // If async compression hits an unexpected FS error, remove temp or leave bounded.
  } finally {
    pruneArchivesSync(directory, filename, state.size);
  }
}

function flushStateSync(state) {
  if (!state.bufferBytes) return;
  const chunk = state.buffer;
  state.buffer = '';
  state.bufferBytes = 0;
  appendFileSync(state.file, chunk, { mode: 0o600 });
}

function rotateState(state, sync = false) {
  flushStateSync(state);
  if (!existsSync(state.file) || statSync(state.file).size === 0) {
    state.size = 0;
    state.day = new Date().toDateString();
    return;
  }
  const stagingPath = path.join(state.directory, `.${state.filename}.rotating-${stampTag()}`);
  renameSync(state.file, stagingPath);
  state.size = 0;
  state.day = new Date().toDateString();
  if (sync) {
    const raw = readFileSync(stagingPath);
    if (raw.length > 0) {
      const gzPath = path.join(state.directory, `${state.filename}.${stampTag()}.gz`);
      writeFileSync(gzPath, gzipSync(raw, { level: 6 }), { mode: 0o600 });
    }
    unlinkSync(stagingPath);
    pruneArchivesSync(state.directory, state.filename, state.size);
  } else {
    pendingChain = pendingChain
      .then(() => compressRotatingSegment(stagingPath, state.directory, state.filename, state))
      .catch(() => {});
  }
}

function scheduleAsyncFlush(state) {
  if (state.flushScheduled) return;
  state.flushScheduled = true;
  pendingChain = pendingChain.then(async () => {
    state.flushScheduled = false;
    if (!state.bufferBytes) return;
    const chunk = state.buffer;
    state.buffer = '';
    state.bufferBytes = 0;
    await appendFile(state.file, chunk, { mode: 0o600 });
  }).catch(() => {
    state.flushScheduled = false;
    console.error('diagnostic.storage_unavailable');
  });
}

export async function flushDiagnostics() {
  await pendingChain;
  for (const state of fileStates.values()) {
    try {
      flushStateSync(state);
      pruneArchivesSync(state.directory, state.filename, state.size);
    } catch { /* Ignore teardown storage errors. */ }
  }
}

export function resetDiagnosticsState() {
  for (const state of fileStates.values()) {
    try { flushStateSync(state); } catch { /* Ignore reset flush failures. */ }
  }
  fileStates.clear();
  ensuredDirs.clear();
}

process.once('exit', () => {
  for (const state of fileStates.values()) {
    try { flushStateSync(state); } catch { /* Best-effort process exit flush. */ }
  }
});

export function logEvent(event, metadata = {}) {
  const safeEvent = /^[a-z][a-z0-9_.]{0,79}$/.test(event) ? event : 'diagnostic.invalid_event';
  const store = context.getStore();
  const line = JSON.stringify({
    at: new Date().toISOString(),
    event: safeEvent,
    ...safeMetadata({ requestId: store?.requestId, ...metadata }),
  });
  console.log(line);
  if (process.env.NODE_ENV === 'test' && process.env.CAMPUS_LOG_ENABLE_IN_TEST !== 'true') return;
  try {
    const { directory, filename, file } = activeLogPath();
    const state = getOrInitState(directory, filename, file);
    if (!state.legacySwept) {
      state.legacySwept = true;
      sweepLegacyPlainSegmentsSync(directory, filename);
      pruneArchivesSync(directory, filename, state.size);
    }
    const payload = `${line}\n`;
    const bytes = Buffer.byteLength(payload);
    const today = new Date().toDateString();
    const { segmentBytes } = logLimits();
    if (state.size > 0 && (state.size + bytes > segmentBytes || state.day !== today)) {
      rotateState(state, process.env.CAMPUS_LOG_SYNC === 'true');
    }
    state.buffer += payload;
    state.bufferBytes += bytes;
    state.size += bytes;
    if (process.env.CAMPUS_LOG_SYNC === 'true' || safeEvent === 'server.failed' || state.bufferBytes >= MAX_BUFFER_BYTES) {
      flushStateSync(state);
    } else {
      scheduleAsyncFlush(state);
    }
  } catch {
    console.error('diagnostic.storage_unavailable');
  }
}

export function diagnosticMount(mount) {
  return (req, _res, next) => { req.diagnosticMount = mount; next(); };
}

export function diagnosticRoute(req) {
  if (req.diagnosticRoute) return req.diagnosticRoute;
  const mount = req.diagnosticMount || '';
  const template = typeof req.route?.path === 'string' ? req.route.path.replace(/(:[A-Za-z_][A-Za-z0-9_]*)\([^)]*\)/g, '$1') : '/:unmatched';
  return mount && template.startsWith(`${mount}/`) ? template : `${mount}${template}`;
}

export function requestDiagnostics(req, res, next) {
  req.campusRequest = true;
  const incoming = req.headers['x-request-id'];
  req.requestId = typeof incoming === 'string' && /^[a-zA-Z0-9_-]{8,80}$/.test(incoming) ? incoming : randomUUID();
  res.setHeader('X-Request-ID', req.requestId);
  const started = Date.now();
  const store = { requestId: req.requestId, code: undefined, errorClass: undefined };
  // Normalize legacy direct error responses at the campus composition boundary.
  const json = res.json.bind(res);
  res.json = (body) => {
    if (res.statusCode >= 400) {
      const code = typeof body?.code === 'string' && /^[A-Z_0-9]{1,60}$/.test(body.code) ? body.code : 'REQUEST_FAILED';
      store.code = code;
      const message = body?.safeMessage || ({ 400: '请检查填写内容后重试。', 401: '请先登录后重试。', 403: '没有权限执行此操作。', 404: '内容不存在或不可访问。', 409: '内容已更新，请刷新后重试。', 413: '上传内容过大，请缩短后重试。', 429: '操作较频繁，请稍后重试。' }[res.statusCode] || '服务暂时不可用，请稍后重试。');
      return json({ success: false, error: message, message, code, requestId: req.requestId, ...(code === 'VALIDATION_FAILED' ? { details: safeValidationDetails(body?.details) } : {}) });
    }
    return json(body);
  };
  context.run(store, () => {
    logEvent('request.started', { method: req.method });
    res.once('finish', () => {
      const durationMs = Date.now() - started;
      const extra = {};
      if (res.statusCode >= 400 || durationMs >= 1000) {
        Object.assign(extra, memorySnapshot());
        if (res.statusCode >= 400) {
          const code = store.code || 'REQUEST_FAILED';
          extra.code = code;
          if (store.errorClass) extra.errorClass = store.errorClass;
          Object.assign(extra, inferDiagnosticTriage(code, res.statusCode));
        } else {
          extra.stage = 'slow_request';
          extra.hint = 'inspect_route_query_or_upstream_latency';
        }
      }
      logEvent('request.completed', {
        requestId: req.requestId,
        method: req.method,
        route: diagnosticRoute(req),
        status: res.statusCode,
        durationMs,
        ...extra,
      });
    });
    next();
  });
}

export function noteRequestError(error, code) {
  const store = context.getStore();
  if (!store) return;
  if (code) store.code = code;
  if (error?.name && /^[A-Za-z0-9_]{1,60}$/.test(error.name)) store.errorClass = error.name;
}
