import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { gunzipSync } from 'node:zlib';

const repoRoot = fileURLToPath(new URL('../../', import.meta.url));

const HINT_DESCRIPTIONS = {
  check_ai_provider_env_keys: '检查 backend/.env 中 AI_PROVIDER 及对应 API Key（如 DEEPSEEK_API_KEY）是否已正确配置。',
  check_ai_provider_connectivity: '上游文本大模型连接异常或超时，检查代理/网络与供应商服务状态。',
  model_output_diverged_from_source_facts: 'AI 输出触发了真实事实防编造拦截（新增了原文没有的数字/强化了职责），系统已安全拒绝覆盖用户原文。',
  discovery_output_ungrounded_against_turns: '兴趣交流总结引用了非原文事实被安全拦截，用户已答记录完好，重试即可。',
  check_dashscope_or_qwen_api_key: '图片/扫描件 OCR 未配置 DASHSCOPE_API_KEY（或 QWEN_API_KEY），原件已保留在暂存区。',
  check_dashscope_latency_continue_recovers: '百炼 OCR 响应超时，已完成页已落库，用户点击“继续读取”即可从断点续跑。',
  inspect_ocr_upstream_status_continue_recovers: '百炼 OCR 返回异常，原件已保留，可稍后从导入记录继续读取。',
  check_headless_chromium_cpu_and_ram: '离线 PDF 渲染超时，检查容器 Chromium 可用性与 768m 内存水位（rssMb）。',
  check_chromium_binary_or_corrupt_pdf: '离线 PDF 渲染失败，检查 CHROMIUM_PATH 或上传文件是否损坏。',
  single_flight_pdf_gate_active: '单并发重负载锁（PDF/扫描渲染）正忙，稍后重试即可，非故障。',
  single_flight_import_gate_active: '导入解析子进程单并发门禁正忙，原件已收好，稍后继续即可。',
  single_flight_asr_gate_active: '语音转写单并发门禁正忙，客户端重试即可。',
  check_mongodb_service_and_uri: 'MongoDB 不可达，检查 mongo 容器健康状态（27018/campus_data）与 MONGODB_URI。',
  check_mongodb_credentials: 'MongoDB 认证失败（code 18），核对 mongo_app_password 密钥文件。',
  check_clerk_secret_and_directory_reachability: '正式认证服务不可达，核对 CLERK_SECRET_KEY / CLERK_PUBLISHABLE_KEY 及外网连通性。',
  check_verified_email_and_campus_teacher_uids: '账号无教师权限：需在 Clerk 验证主邮箱并将 UID 加入后端 CAMPUS_TEACHER_UIDS。',
  client_has_stale_resume_revision: '多窗口并发编辑触发简历 revision CAS 保护，刷新获取最新版本即可。',
  client_has_stale_job_timestamp: '岗位在其他窗口已被修改，刷新最新岗位后再保存。',
  concurrent_profile_edit_requires_choice: '个人资料存在跨页冲突，需由用户在界面选择保留或替换。',
  inspect_validation_field_codes: '客户端提交字段未通过 Zod 校验，结合 requestId 查看前端校正项。',
  input_exceeded_campus_resource_bounds: '上传文件大小/页数/字数超过校园端安全配额上限。',
  check_audio_capture_ffmpeg_or_qwen_asr: '语音转写失败，检查录音是否静音、ffmpeg 是否可用以及百炼 Qwen ASR 配额。',
  inspect_route_query_or_upstream_latency: '慢请求（>=1000ms），检查是否涉及外部模型/OCR 调用或数据库查询耗时。',
};

export function parseArgs(argv) {
  const opts = {
    dir: process.env.CAMPUS_LOG_DIR || path.join(repoRoot, 'logs'),
    requestId: '',
    code: '',
    sinceMinutes: 0,
    errorsOnly: false,
    limit: 20,
    json: false,
  };
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '--dir' && argv[i + 1]) opts.dir = path.resolve(argv[++i]);
    else if (arg === '--request-id' && argv[i + 1]) opts.requestId = argv[++i];
    else if (arg === '--code' && argv[i + 1]) opts.code = argv[++i].toUpperCase();
    else if (arg === '--since-minutes' && argv[i + 1]) opts.sinceMinutes = Number(argv[++i]) || 0;
    else if (arg === '--limit' && argv[i + 1]) opts.limit = Math.max(1, Number(argv[++i]) || 20);
    else if (arg === '--errors') opts.errorsOnly = true;
    else if (arg === '--json') opts.json = true;
  }
  if (!opts.requestId && !opts.code) opts.errorsOnly = true;
  return opts;
}

export function loadLogEvents(directory) {
  if (!fs.existsSync(directory)) return { files: [], events: [] };
  const names = fs.readdirSync(directory)
    .filter((name) => /^(?:backend|runtime)\.jsonl(?:\..+\.gz|\.\d+)?$/.test(name))
    .map((name) => {
      const full = path.join(directory, name);
      const st = fs.statSync(full);
      return { name, full, size: st.size, mtimeMs: st.mtimeMs, compressed: name.endsWith('.gz') };
    })
    .sort((a, b) => a.mtimeMs - b.mtimeMs);

  const events = [];
  for (const file of names) {
    let text = '';
    try {
      const raw = fs.readFileSync(file.full);
      text = (file.compressed ? gunzipSync(raw) : raw).toString('utf8');
    } catch {
      continue;
    }
    for (const line of text.split(/\r?\n/)) {
      if (!line.trim()) continue;
      try {
        const parsed = JSON.parse(line);
        if (parsed && typeof parsed === 'object') events.push({ ...parsed, _file: file.name });
      } catch { /* Skip truncated line if any. */ }
    }
  }
  events.sort((a, b) => String(a.at || '').localeCompare(String(b.at || '')));
  return { files: names, events };
}

export function triageLogs(options) {
  const { files, events } = loadLogEvents(options.dir);
  const cutoff = options.sinceMinutes > 0 ? Date.now() - options.sinceMinutes * 60_000 : 0;
  const filtered = events.filter((ev) => {
    if (cutoff && Date.parse(ev.at || '') < cutoff) return false;
    if (options.requestId && ev.requestId !== options.requestId) return false;
    if (options.code && ev.code !== options.code) return false;
    if (options.errorsOnly && !options.requestId) {
      return ev.event === 'request.failed'
        || ev.event === 'server.failed'
        || ev.event === 'database.error'
        || ev.event === 'database.unavailable'
        || (ev.event === 'request.completed' && ((ev.status || 0) >= 400 || (ev.durationMs || 0) >= 1000));
    }
    return true;
  });

  const byCode = {};
  let peakRssMb = 0;
  for (const ev of filtered) {
    if (ev.code) byCode[ev.code] = (byCode[ev.code] || 0) + 1;
    if (Number.isFinite(ev.rssMb) && ev.rssMb > peakRssMb) peakRssMb = ev.rssMb;
  }
  const recent = filtered.slice(-options.limit).map((ev) => ({
    ...ev,
    advice: ev.hint && HINT_DESCRIPTIONS[ev.hint] ? HINT_DESCRIPTIONS[ev.hint] : undefined,
  }));

  return {
    directory: options.dir,
    scannedFiles: files.map((f) => ({ name: f.name, bytes: f.size, compressed: f.compressed })),
    totalBytesOnDisk: files.reduce((sum, f) => sum + f.size, 0),
    matchedCount: filtered.length,
    peakRssMb: peakRssMb || null,
    countsByCode: byCode,
    recent,
  };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const opts = parseArgs(process.argv.slice(2));
  const report = triageLogs(opts);
  if (opts.json) {
    console.log(JSON.stringify(report, null, 2));
  } else {
    console.log(`=== 职芽日志快速排障报告 ===`);
    console.log(`日志目录: ${report.directory}`);
    console.log(`已扫描文件: ${report.scannedFiles.length} 个（磁盘总占用 ${(report.totalBytesOnDisk / 1024).toFixed(1)} KiB）`);
    console.log(`匹配事件数: ${report.matchedCount}${report.peakRssMb ? ` · 峰值内存 RSS: ${report.peakRssMb} MiB` : ''}`);
    if (Object.keys(report.countsByCode).length > 0) {
      console.log(`错误码分布: ${Object.entries(report.countsByCode).map(([k, v]) => `${k}(${v})`).join(', ')}`);
    }
    console.log('');
    if (!report.recent.length) {
      console.log('未发现匹配的异常或慢请求记录。');
    } else {
      for (const ev of report.recent) {
        const meta = [
          ev.status ? `HTTP ${ev.status}` : '',
          ev.method && ev.route ? `${ev.method} ${ev.route}` : '',
          ev.code ? `code=${ev.code}` : '',
          ev.stage ? `stage=${ev.stage}` : '',
          Number.isFinite(ev.durationMs) ? `${ev.durationMs}ms` : '',
          Number.isFinite(ev.rssMb) ? `rss=${ev.rssMb}MB` : '',
          ev.requestId ? `req=${ev.requestId}` : '',
          `[${ev._file}]`,
        ].filter(Boolean).join(' · ');
        console.log(`- ${ev.at} [${ev.event}] ${meta}`);
        if (ev.advice) console.log(`  ↳ 排障建议: ${ev.advice}`);
      }
    }
  }
}
