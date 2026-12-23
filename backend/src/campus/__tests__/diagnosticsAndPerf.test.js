import { before, after, test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import { existsSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { gunzipSync } from 'node:zlib';
import express from 'express';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import Resume from '../../models/Resume.model.js';
import UserProfile from '../../models/UserProfile.model.js';
import Interview from '../../models/Interview.model.js';
import {
  CampusConfirmLedger,
  CampusDiscoveryConfirmation,
  CampusImportDraft,
  CampusImportQuota,
  CampusSaveOperation,
  CampusStudent,
} from '../models.js';
import { campusError } from '../errors.js';
import { globalErrorHandler } from '../../middleware/globalErrorHandler.js';
import {
  diagnosticMount,
  flushDiagnostics,
  inferDiagnosticTriage,
  logEvent,
  requestDiagnostics,
  resetDiagnosticsState,
} from '../../utils/diagnostics.js';
import { triageLogs } from '../../../../scripts/local/triage-logs.mjs';

let memory;
let server;
let importDir;
let uid = 'perf-test-student';
const savedEnv = Object.fromEntries([
  'NODE_ENV',
  'APP_PROFILE',
  'HOST',
  'DEV_BYPASS_AUTH',
  'DEV_USER_UID',
  'FRONTEND_URL',
  'CLERK_SECRET_KEY',
  'REDIS_URL',
  'CACHE_ENABLED',
  'CAMPUS_IMPORT_DIR',
  'CAMPUS_LOG_DIR',
  'CAMPUS_LOG_ENABLE_IN_TEST',
  'CAMPUS_LOG_SEGMENT_BYTES',
  'CAMPUS_LOG_MAX_FILES',
  'CAMPUS_LOG_MAX_BYTES',
].map((k) => [k, process.env[k]]));

before(async () => {
  process.env.NODE_ENV = 'test';
  process.env.APP_PROFILE = 'campus-local';
  process.env.HOST = '127.0.0.1';
  process.env.DEV_BYPASS_AUTH = 'true';
  process.env.DEV_USER_UID = 'multi-resume-student';
  process.env.FRONTEND_URL = 'http://127.0.0.1:5173';
  process.env.CLERK_SECRET_KEY = '';
  process.env.REDIS_URL = '';
  process.env.CACHE_ENABLED = 'false';
  importDir = await fs.mkdtemp(path.join(os.tmpdir(), 'campus-diag-perf-import-'));
  process.env.CAMPUS_IMPORT_DIR = importDir;
  const cache = await import('../../middleware/cacheLayer.js');
  await cache.closeCacheConnection();
  memory = await MongoMemoryServer.create();
  await mongoose.connect(memory.getUri());
  await Promise.all([
    Resume.init(),
    UserProfile.init(),
    Interview.init(),
    CampusStudent.init(),
    CampusImportQuota.init(),
    CampusImportDraft.init(),
    CampusConfirmLedger.init(),
    CampusDiscoveryConfirmation.init(),
    CampusSaveOperation.init(),
  ]);
  const { default: importsRouter } = await import('../imports.js');
  const { default: resumeRouter } = await import('../../routes/resume.js');
  const app = express();
  app.use(requestDiagnostics, express.json());
  app.use((req, _res, next) => { req.user = { uid }; next(); });
  app.use('/api/campus', diagnosticMount('/api/campus'), importsRouter);
  app.use('/api/resumes', diagnosticMount('/api/resumes'), resumeRouter);
  app.get('/api/campus/boom', (_req, _res, next) => {
    next(campusError(503, 'OCR_UNAVAILABLE', '图片识别暂未配置 PRIVATE_NEVER_LEAK'));
  });
  app.use(globalErrorHandler);
  server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
});

after(async () => {
  resetDiagnosticsState();
  if (server) await new Promise((resolve) => server.close(resolve));
  await (await import('../../middleware/cacheLayer.js')).closeCacheConnection();
  await (await import('../../campusServer.js')).closeHealthRedis();
  await mongoose.disconnect();
  if (memory) await memory.stop();
  if (importDir) await fs.rm(importDir, { recursive: true, force: true });
  for (const [k, v] of Object.entries(savedEnv)) {
    if (v === undefined) delete process.env[k];
    else process.env[k] = v;
  }
});

test('diagnostics rotates into gzip archives, sweeps legacy files, enforces byte/count caps, and powers triageLogs', async () => {
  const logDir = await fs.mkdtemp(path.join(os.tmpdir(), 'campus-log-gzip-'));
  try {
    // Seed a legacy uncompressed .1 file to verify automatic migration
    writeFileSync(
      path.join(logDir, 'backend.jsonl.1'),
      `${JSON.stringify({ at: '2026-12-22T00:00:00.000Z', event: 'request.failed', requestId: 'req-legacy-01', status: 503, code: 'AI_KEY_MISSING', stage: 'ai_provider', hint: 'check_ai_provider_env_keys' })}\n`,
    );

    process.env.CAMPUS_LOG_DIR = logDir;
    process.env.CAMPUS_LOG_ENABLE_IN_TEST = 'true';
    process.env.CAMPUS_LOG_SEGMENT_BYTES = '1200';
    process.env.CAMPUS_LOG_MAX_FILES = '3';
    process.env.CAMPUS_LOG_MAX_BYTES = '6000';
    resetDiagnosticsState();

    // Hit real error route to verify request.failed + request.completed triage metadata
    const res = await fetch(`http://127.0.0.1:${server.address().port}/api/campus/boom`, {
      headers: { 'x-request-id': 'req-boom-check-001' },
    });
    assert.equal(res.status, 503);
    const reqId = res.headers.get('x-request-id');
    assert.equal(reqId, 'req-boom-check-001');

    // Emit enough events to trigger multiple gzip rotations & retention pruning
    for (let i = 0; i < 65; i += 1) {
      logEvent('request.completed', {
        requestId: `req-bulk-${String(i).padStart(4, '0')}`,
        method: 'GET',
        route: '/api/campus/me',
        status: i % 15 === 0 ? 429 : 200,
        code: i % 15 === 0 ? 'PDF_BUSY' : undefined,
        ...inferDiagnosticTriage(i % 15 === 0 ? 'PDF_BUSY' : undefined, i % 15 === 0 ? 429 : 200),
        durationMs: 12 + i,
        rssMb: 142.5,
      });
    }
    await flushDiagnostics();

    assert.equal(existsSync(path.join(logDir, 'backend.jsonl.1')), false, 'legacy plain segment must be swept');
    const files = readdirSync(logDir);
    const gzFiles = files.filter((name) => name.startsWith('backend.jsonl.') && name.endsWith('.gz'));
    assert.ok(gzFiles.length >= 1 && gzFiles.length <= 3, `expected 1..3 gz archives, got ${gzFiles.length}`);

    // Verify every .gz file decompresses into valid JSONL
    for (const gz of gzFiles) {
      const text = gunzipSync(await fs.readFile(path.join(logDir, gz))).toString('utf8');
      const lines = text.trim().split('\n');
      assert.ok(lines.length >= 1);
      assert.equal(typeof JSON.parse(lines[0]).event, 'string');
    }

    const totalDiskBytes = files.reduce((sum, name) => sum + statSync(path.join(logDir, name)).size, 0);
    assert.ok(totalDiskBytes <= 6000, `expected total log bytes <= 6000, got ${totalDiskBytes}`);

    // Verify triageLogs reads across both active .jsonl and compressed .gz archives
    const summary = triageLogs({ dir: logDir, errorsOnly: true, limit: 20 });
    assert.ok(summary.scannedFiles.some((f) => f.compressed));
    assert.ok(summary.matchedCount >= 1);
    assert.equal(summary.peakRssMb, 142.5);
  } finally {
    delete process.env.CAMPUS_LOG_ENABLE_IN_TEST;
    delete process.env.CAMPUS_LOG_SEGMENT_BYTES;
    delete process.env.CAMPUS_LOG_MAX_FILES;
    delete process.env.CAMPUS_LOG_MAX_BYTES;
    delete process.env.CAMPUS_LOG_DIR;
    resetDiagnosticsState();
    await fs.rm(logDir, { recursive: true, force: true });
  }
});

test('multi-resume import supports createNew standalone resume, batched list excludes blocks, and restore leaves prior resumes intact', async () => {
  uid = 'multi-resume-student';
  const r1 = await Resume.create({ userId: uid, title: '社团旧简历A', originalText: '社团经历A'.repeat(200) });
  const r2 = await Resume.create({ userId: uid, title: '课程旧简历B', originalText: '课程经历B'.repeat(200) });

  const draft = await CampusImportDraft.create({
    userId: uid,
    status: 'ready',
    filename: '暑期实习新简历.pdf',
    uploadComplete: true,
    parseComplete: true,
    blocks: [{ id: 'p1', text: '大段解析原文'.repeat(400), status: 'read' }],
    modelState: { calls: [{ model: 'deepseek-flash', status: 'completed', raw: '{}'.repeat(400) }] },
    result: {
      name: '陈同学',
      education: [{ institution: '测试大学', degree: '本科', field: '软件工程', dateText: '2025.09-至今', sourceBlockId: 'p1' }],
      experiences: [{ kind: 'project', title: '新课程项目', fullText: '完成了校园小程序前端页面。', sourceBlockId: 'p1' }],
      skills: [{ name: 'React', evidence: 'React' }],
      otherMaterials: '',
    },
  });
  draft.filePath = path.join(importDir, `${draft.id}.pdf`);
  await fs.writeFile(draft.filePath, 'pdf-bytes');
  await draft.save();

  const port = server.address().port;
  // Batched list endpoint returns summary without blocks/modelState
  const listRes = await fetch(`http://127.0.0.1:${port}/api/campus/imports`);
  const listJson = await listRes.json();
  assert.equal(listRes.status, 200);
  assert.equal(listJson.data.items.length, 1);
  assert.equal(listJson.data.items[0].blocks, undefined);

  // Without createNew or resumeId when 2 resumes exist -> still rejects with 409 IMPORT_RESUME_REQUIRED
  const missingTarget = await fetch(`http://127.0.0.1:${port}/api/campus/imports/${draft.id}/confirm`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ resumeTitle: '独立新简历C' }),
  });
  assert.equal(missingTarget.status, 409);
  assert.equal((await missingTarget.json()).code, 'IMPORT_RESUME_REQUIRED');

  // With createNew: true -> creates standalone 3rd resume without overwriting r1 or r2!
  const created = await fetch(`http://127.0.0.1:${port}/api/campus/imports/${draft.id}/confirm`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ createNew: true, resumeTitle: '独立新简历C' }),
  });
  const createdJson = await created.json();
  assert.equal(created.status, 200);
  assert.equal(createdJson.saved, true);
  const newResumeId = createdJson.data.resumeId;
  assert.notEqual(newResumeId, String(r1._id));
  assert.notEqual(newResumeId, String(r2._id));
  assert.equal(await Resume.countDocuments({ userId: uid, deleting: { $ne: true } }), 3);

  // Idempotent retry does not create a 4th resume
  const replay = await fetch(`http://127.0.0.1:${port}/api/campus/imports/${draft.id}/confirm`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ createNew: true, resumeTitle: '独立新简历C' }),
  });
  assert.equal(replay.status, 200);
  assert.equal(await Resume.countDocuments({ userId: uid, deleting: { $ne: true } }), 3);

  // Summary projection on GET /api/resumes?summary=1 omits large originalText
  const summaryRes = await fetch(`http://127.0.0.1:${port}/api/resumes?sort=-lastModified&limit=1&summary=1`, {
    headers: { Origin: 'http://127.0.0.1:5173' },
  });
  if (summaryRes.status === 200) {
    const summaryPayload = await summaryRes.json();
    const row = summaryPayload.data?.[0];
    assert.ok(row);
    assert.equal(typeof row.title, 'string');
    assert.equal(row.originalText, undefined);
  }

  // Restore deletes only the newly created 3rd resume, leaving r1 and r2 untouched
  const restored = await fetch(`http://127.0.0.1:${port}/api/campus/imports/${draft.id}/restore`, { method: 'POST' });
  assert.equal(restored.status, 200);
  assert.equal(await Resume.countDocuments({ userId: uid, deleting: { $ne: true } }), 2);
  assert.ok(await Resume.exists({ _id: r1._id }));
  assert.ok(await Resume.exists({ _id: r2._id }));
});

test('discovery confirmationView self-heals expired ledger once all target receipts are persisted, and saveMaterial slims completed frozen payload', async () => {
  const { confirmationView } = await import('../discoveryConfirmation.js');
  const { saveMaterial, recoverMaterialSave } = await import('../materialSave.js');

  const studentUid = 'self-heal-owner';
  const session = await Interview.create({
    userId: studentUid,
    purpose: 'discovery',
    jobRole: '交流',
    industry: '交流',
    experienceLevel: 'unknown',
    mode: 'behavioral',
    status: 'completed',
    confirmationPending: true,
    answers: [{ questionId: 'q1', question: '兴趣？', transcript: '我喜欢摄影' }],
    discovery: {
      summary: '喜欢摄影',
      advice: [],
      candidates: [{ id: 'int-1', kind: 'interest', value: '摄影', source: { questionId: 'q1', excerpt: '我喜欢摄影' } }],
    },
  });
  const receipt = String(session._id);
  await CampusStudent.create({ uid: studentUid, interests: ['摄影'], confirmationReceipts: [receipt] });
  await CampusDiscoveryConfirmation.create({
    interviewId: session._id,
    userId: studentUid,
    status: 'saving',
    leaseUntil: new Date(Date.now() - 1000),
    steps: {},
    frozen: {
      candidates: [{ id: 'int-1', value: '摄影' }],
      expected: { collegeStudent: null, major: '' },
      resolutions: {},
      plans: [
        { kind: 'profile', considered: false },
        { kind: 'student', considered: true },
      ],
    },
  });

  const view = await confirmationView(session);
  assert.equal(view.status, 'completed');
  assert.equal((await Interview.findById(session._id).lean()).confirmationPending, false);

  const saved = await saveMaterial({
    kind: 'resume',
    uid: studentUid,
    body: { operationId: 'slim-save-op-001', title: '瘦身测试简历', originalText: '长文本内容'.repeat(500) },
  });
  assert.equal(saved.title, '瘦身测试简历');
  const opLedger = await CampusSaveOperation.findOne({ userId: studentUid, operationId: 'slim-save-op-001' }).lean();
  assert.equal(opLedger.status, 'completed');
  assert.equal(opLedger.frozen.document, undefined, 'duplicate large frozen.document should be pruned on completion');
  const replayed = await recoverMaterialSave('resume', studentUid, 'slim-save-op-001');
  assert.equal(replayed.id, saved.id);
});
