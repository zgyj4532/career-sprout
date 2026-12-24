import { useCallback, useEffect, useRef, useState } from 'react'
import { campusData } from '../api'
import RequestError from './RequestError'
import useUnsavedWork from '../hooks/useUnsavedWork'

function TargetEditor({ target, onChanged, onWorkChange }) {
  const [draft, setDraft] = useState(target.draft)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(null)
  const dirty = draft !== target.draft
  useUnsavedWork(dirty)
  const work = busy ? 'working' : dirty ? 'editing' : null
  const workId = `${target.id}:${target.revision}`
  useEffect(() => {
    onWorkChange(workId, work)
    return () => onWorkChange(workId, null)
  }, [onWorkChange, workId, work])
  const stale = target.stale || error?.code === 'JOB_CHANGED' || error?.code === 'SOURCE_CHANGED'
  async function persist(approve) {
    if (busy || stale) return
    setBusy(true); setError(null)
    try {
      const updated = await campusData(`/me/targets/${target.id}${approve ? '/approve' : ''}`, { method: approve ? 'POST' : 'PATCH', body: JSON.stringify(approve ? { revision: target.revision } : { draft, revision: target.revision }) })
      onChanged(updated)
    } catch (err) { setError(err) } finally { setBusy(false) }
  }
  return <article className="campus-panel"><h3>{target.company || '企业定向版本'} · {target.title || target.jobTitle || '所选岗位'}</h3><p>版本 {target.revision} · {stale ? '依据已变化，此版本不能确认或导出' : target.classGeneratedBy && target.classGeneratedRevision === target.revision && !dirty ? '由班级教师生成；班级授权有效时可供该教师导出' : target.approved && !dirty ? '已确认，可在独立授权范围内导出' : '尚未确认，不能按独立授权导出'}</p>
    <RequestError error={error} />
    {stale && <p className="campus-note">原始简历或岗位要求已变化。请先复制要保留的文字，再在上方选择最新的原始简历和对应岗位，重新生成定向版本并核对事实。旧版本仅供对照，不能重新确认。</p>}
    {target.classGeneratedBy && <p>修改并保存会使原来的班级生成版本失效，教师需要重新生成；原始简历不会被覆盖。独立授权仍按原有确认规则处理。</p>}
    {dirty && <p role="status">定向稿有未保存修改。</p>}
    <details open={dirty}><summary>查看或编辑此版本</summary>
    <label>定向简历正文<textarea disabled={busy} readOnly={stale} value={draft} maxLength={20000} onChange={(event) => setDraft(event.target.value)} /></label>
    <ul>{(target.changes || []).map((change) => <li key={change}>{change}</li>)}</ul><ul>{(target.questions || []).map((question) => <li key={question}>{question}</li>)}</ul>
    <div className="campus-actions"><button type="button" disabled={busy || stale || !dirty || !draft.trim()} onClick={() => persist(false)}>保存修改（取消旧确认）</button><button type="button" disabled={busy || stale || dirty || target.approved} onClick={() => persist(true)}>确认此版本的事实，允许授权教师导出</button><button type="button" disabled={busy || !dirty} onClick={() => setDraft(target.draft)}>放弃未保存修改</button></div>
    </details>
    {error?.status === 409 && !stale && <p>服务器版本已变化。请先复制你要保留的文字，再刷新页面读取最新版本；不会自动覆盖你的编辑。</p>}
  </article>
}
export default function TargetResumes({ resumeId, jobId, disabled, onWorkChange }) {
  const [targets, setTargets] = useState([])
  const [error, setError] = useState(null)
  const [busy, setBusy] = useState(false)
  const [editorWork, setEditorWork] = useState({})
  const reportEditorWork = useCallback((id, work) => {
    setEditorWork((current) => {
      if ((current[id] ?? null) === work) return current
      if (work) return { ...current, [id]: work }
      const { [id]: _, ...remaining } = current
      return remaining
    })
  }, [])
  const workStates = Object.values(editorWork)
  const work = busy || workStates.includes('working') ? 'working' : workStates.includes('editing') ? 'editing' : null
  useEffect(() => { onWorkChange?.(work) }, [onWorkChange, work])
  const listVersion = useRef(0)
  async function load() {
    const version = ++listVersion.current
    try { const rows = await campusData('/me/targets'); if (version === listVersion.current) { setTargets(rows); setError(null) } } catch (err) { if (version === listVersion.current) setError(err) }
  }
  useEffect(() => { load(); return () => { listVersion.current += 1 } }, [])
  async function generate() {
    if (busy) return
    listVersion.current += 1
    setBusy(true); setError(null)
    try { const target = await campusData(`/me/resumes/${resumeId}/target`, { method: 'POST', body: JSON.stringify({ jobId }) }); setTargets((current) => [target, ...current.filter((row) => row.id !== target.id)]) } catch (err) { setError(err) } finally { setBusy(false) }
  }
  return <section className="campus-panel resume-versions-card campus-form"><h2>企业定向简历</h2><RequestError error={error} onRetry={load} />
    {work === 'working' && <p role="status">正在处理定向版本，请稍候…</p>}
    <details className="campus-tool"><summary>按某个岗位另存一份简历</summary><p>用已保存的简历另存一份贴合岗位的版本，不改你原来的简历。</p><button type="button" disabled={disabled || busy || !resumeId || !jobId} onClick={generate}>{busy ? '正在生成新版本…' : '按岗位生成一份新简历'}</button>
    {(!resumeId || !jobId) ? <p className="resume-label-hint">先在「编辑简历」保存并选定简历，再去「找个方向」录入或选好岗位，这个按钮就会点亮。</p> : disabled ? <p className="resume-label-hint">当前有未保存的编辑或正在处理其他操作，先保存后再生成。</p> : null}</details>
    {targets.map((target) => <TargetEditor key={`${target.id}:${target.revision}`} target={target} onWorkChange={reportEditorWork} onChanged={(updated) => { listVersion.current += 1; setTargets((current) => current.map((row) => row.id === updated.id ? updated : row)) }} />)}
  </section>
}
