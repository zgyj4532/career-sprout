import { useState } from 'react'
import { downloadDiagnostics, errorText } from '../api'
import { describeErrorGuide } from '../errorGuide'
import { safeValidationDetails, validationCorrection } from '../validation'

export default function RequestError({ error, onRetry }) {
  const [copied, setCopied] = useState(false)
  const [copiedId, setCopiedId] = useState(false)
  if (!error) return null
  const summary = errorText(error)
  const hasKnownGuidance = Boolean(error.requireApiKey || error.code || error.status)
  const guide = hasKnownGuidance ? describeErrorGuide(error) : null
  const shortId = typeof error.requestId === 'string' && error.requestId ? error.requestId.slice(0, 8) : ''
  const details = JSON.stringify({ requestId: error.requestId, code: error.code, status: error.status, method: error.method, route: error.path }, null, 2)
  return <div className="campus-error" role="alert">
    <p className="campus-error-summary"><strong>{summary}</strong></p>
    {error.code === 'VALIDATION_FAILED' && <ul className="campus-error-fields">{safeValidationDetails(error.details).map((detail, index) => <li key={`${detail.field}:${index}`}>{validationCorrection(detail)}</li>)}</ul>}
    {guide && <p className="campus-error-help">{guide.reassurance}{guide.nextStep ? ` ${guide.nextStep}` : ''}</p>}
    <div className="campus-actions campus-error-actions">
      {onRetry && <button type="button" className="primary" onClick={onRetry}>重试</button>}
      {error.requestId && (
        <button
          type="button"
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(error.requestId)
              setCopiedId(true)
            } catch {
              setCopiedId(false)
            }
          }}
        >
          {copiedId ? '已复制求助编号' : `复制求助编号（${shortId}）`}
        </button>
      )}
    </div>
    <details className="campus-error-tech"><summary>给维护人员的排查信息（普通同学不用管，不含个人材料）</summary>
      <pre>{details}</pre>
      <div className="campus-actions">
        <button type="button" onClick={async () => { try { await navigator.clipboard.writeText(details); setCopied(true) } catch { setCopied(false) } }}>{copied ? '已复制' : '复制完整排查信息'}</button>
        <button type="button" onClick={downloadDiagnostics}>下载本次诊断</button>
      </div>
    </details>
  </div>
}
