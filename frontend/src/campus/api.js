import { safeValidationDetails } from './validation'
import { ERROR_GUIDES } from './errorGuide'

const API_BASE = import.meta.env.BASE_URL === '/' ? '' : import.meta.env.BASE_URL.replace(/\/$/, '')
export function apiPath(path, baseUrl = API_BASE) {
  return path.startsWith('/api/') ? `${baseUrl}${path}` : path
}

const events = []
const MAX_EVENTS = 200
const safeCode = (value) => typeof value === 'string' && /^[A-Za-z0-9_.:-]{1,100}$/.test(value) ? value : undefined
const routes = /^\/api\/(?:campus(?:\/(?:auth|me|jobs|teachers|teacher|resumes|imports))?|resumes|interview|user-profiles)(?:\/|$)/
function routeTemplate(path) {
  const pathname = path.split('?')[0]
  if (!routes.test(pathname)) return '/api/other'
  const literals = new Set(['api', 'campus', 'auth', 'status', 'register', 'login', 'verify-email', 'resend-verification', 'me', 'jobs', 'teachers', 'teacher', 'resumes', 'imports', 'interview', 'user-profiles', 'analyze', 'gap', 'polish', 'target', 'targets', 'approve', 'sharing', 'candidates', 'export', 'download', 'start', 'answer', 'complete', 'transcribe', 'history', 'continue', 'confirm', 'cache'])
  return pathname.split('/').map((part) => !part || literals.has(part) ? part : ':id').join('/')
}

export function logClientEvent(event, metadata = {}) {
  if (!safeCode(event)) return
  const row = { timestamp: new Date().toISOString(), event }
  for (const key of ['requestId', 'code', 'state', 'method']) {
    const value = safeCode(metadata[key])
    if (value) row[key] = value
  }
  for (const key of ['status', 'durationMs', 'bytes', 'attempt']) {
    if (Number.isFinite(metadata[key])) row[key] = Math.max(0, Math.round(metadata[key]))
  }
  // Only the HTTP boundary supplies a route; never accept arbitrary personal metadata.
  if (typeof metadata.route === 'string' && routes.test(metadata.route)) row.route = routeTemplate(metadata.route)
  events.push(row)
  if (events.length > MAX_EVENTS) events.splice(0, events.length - MAX_EVENTS)
}

export function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = Array.from(filename, (character) => character.charCodeAt(0) < 32 || '\\/:*?"<>|'.includes(character) ? '_' : character).join('')
  document.body.append(link)
  link.click()
  link.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

export function downloadDiagnostics() {
  downloadBlob(new Blob([JSON.stringify({ product: 'CareerSprout', events }, null, 2)], { type: 'application/json' }), 'careersprout-diagnostics.json')
}

export class CampusApiError extends Error {
  constructor(message, status = 0, details = {}) {
    super(message)
    this.name = 'CampusApiError'
    this.status = status
    this.code = safeCode(details.code) || 'REQUEST_FAILED'
    this.requestId = safeCode(details.requestId)
    this.method = details.method
    this.path = details.path
    this.requireApiKey = Boolean(details.requireApiKey)
    this.details = this.code === 'VALIDATION_FAILED' ? safeValidationDetails(details.details) : []
  }
}

const RECOVERY_MESSAGES = Object.fromEntries(
  Object.entries(ERROR_GUIDES).map(([code, guide]) => [code, guide.message]),
)

export async function campusFetch(path, options = {}) {
  const requestId = crypto.randomUUID()
  const method = options.method || 'GET'
  const route = routeTemplate(path)
  const started = performance.now()
  const headers = new Headers(options.headers || {})
  headers.set('X-Request-ID', requestId)
  if (!(options.body instanceof FormData) && options.body && !headers.has('Content-Type')) headers.set('Content-Type', 'application/json')
  logClientEvent('request.started', { requestId, method, route })
  let responseId = requestId
  let status = 0
  const controller = new AbortController()
  let timedOut = false
  const abort = () => controller.abort()
  if (options.signal?.aborted) controller.abort()
  else options.signal?.addEventListener('abort', abort, { once: true })
  const timeout = setTimeout(() => { timedOut = true; controller.abort() }, /\/(?:export|download|imports|jobs\/images)(?:\/|$)/.test(path) ? 300000 : 120000)
  try {
    if (window.Clerk?.session) {
      const token = await window.Clerk.session.getToken()
      if (token) headers.set('Authorization', `Bearer ${token}`)
    }
    const response = await fetch(apiPath(path), { ...options, signal: controller.signal, headers })
    status = response.status
    responseId = safeCode(response.headers.get('X-Request-ID')) || requestId
    const contentType = response.headers.get('content-type') || ''
    if (response.ok && (options.responseType === 'blob' || /application\/(pdf|zip|x-zip-compressed|octet-stream|vnd\.openxmlformats-officedocument)/i.test(contentType) || /^image\//i.test(contentType))) {
      const blob = await response.blob()
      if (options.includeExportManifest) {
        let manifest
        try { manifest = JSON.parse(atob(response.headers.get('X-Export-Manifest') || '')) } catch { manifest = null }
        return { blob, manifest }
      }
      return blob
    }
    if (response.status === 204) return null
    let payload
    try { payload = await response.json() } catch (cause) {
      if (controller.signal.aborted) throw cause
      throw new CampusApiError('服务器返回了无法读取的结果，请重试。', status, { code: 'INVALID_RESPONSE' })
    }
    if (!response.ok || payload?.success === false) {
      // Provider text can contain private inputs; only campus routes own the safe Chinese envelope.
      const knownMessage = Object.hasOwn(RECOVERY_MESSAGES, payload?.code) ? RECOVERY_MESSAGES[payload.code] : null
      const safeMessage = knownMessage || (path.startsWith('/api/campus/') && typeof payload?.message === 'string' && payload.message.length <= 240
        ? payload.message : status === 401 ? '请先登录，再继续操作。' : status === 403 ? '当前账号没有这项操作的权限。' : status === 422 ? '内容暂时无法处理，请检查输入后重试；原有内容仍保留。' : '操作未完成，输入仍保留，请稍后重试。')
      throw new CampusApiError(safeMessage, status, { code: payload?.code, requireApiKey: payload?.requireApiKey, details: payload?.details })
    }
    if (!payload || typeof payload !== 'object') throw new CampusApiError('服务器返回格式不正确，请重试。', status, { code: 'INVALID_RESPONSE' })
    return payload
  } catch (cause) {
    const error = cause instanceof CampusApiError ? cause : new CampusApiError(timedOut ? '等待服务器超时，输入已保留。请检查已保存进度后重试。' : cause?.name === 'AbortError' ? '操作已取消。' : '未能取得服务器结果，请检查连接后重试。', status, { code: timedOut ? 'REQUEST_TIMEOUT' : cause?.name === 'AbortError' ? 'ABORTED' : 'NETWORK_ERROR' })
    Object.assign(error, { requestId: responseId, method, path: route })
    logClientEvent('request.failed', { requestId: responseId, method, route, status, code: error.code })
    throw error
  } finally {
    clearTimeout(timeout)
    options.signal?.removeEventListener('abort', abort)
    logClientEvent('request.completed', { requestId: responseId, method, route, status, durationMs: performance.now() - started })
  }
}

export function errorText(error) {
  if (error?.requireApiKey) return 'AI 服务尚不可用，本次未生成结果。你的输入仍然保留。'
  return error instanceof CampusApiError ? error.message : '操作未完成，请重试；你的输入不会被清空。'
}

export async function campusData(path, options) {
  return (await campusFetch(`/api/campus${path}`, options))?.data
}

export function resumeRows(payload) {
  const rows = payload.data?.data || payload.data
  return Array.isArray(rows) ? rows : []
}
