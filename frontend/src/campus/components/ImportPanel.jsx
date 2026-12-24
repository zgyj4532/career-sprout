import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { campusData, campusFetch, downloadBlob } from '../api'
import { UploadCloudArt } from '../art/Decor'
import ImportConfirm from './ImportConfirm'
import RequestError from './RequestError'
import useUnsavedWork from '../hooks/useUnsavedWork'

const TYPES = { pdf: 'application/pdf', docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', webp: 'image/webp' }
export default function ImportPanel({ disabled: parentDisabled, onSaved, onMutationChange, onWorkChange, onViewResumes, initialDraftId = '', openRequest, profileMode = false }) {
  const [expanded, setExpanded] = useState(false)
  const [drafts, setDrafts] = useState([])
  const [draftTotal, setDraftTotal] = useState(0)
  const [draftPage, setDraftPage] = useState(1)
  const [loadingList, setLoadingList] = useState(false)
  const [draft, setDraft] = useState(null)
  const [result, setResult] = useState(null)
  const [decisions, setDecisions] = useState({})
  const [resumeId, setResumeId] = useState('')
  const [resumeTitle, setResumeTitle] = useState('')
  const [error, setError] = useState(null)
  const [busy, setBusy] = useState(false)
  const [dragOver, setDragOver] = useState(false)
  const [note, setNote] = useState('')
  const [refreshPending, setRefreshPending] = useState(false)
  const disabled = parentDisabled || refreshPending
  const confirmation = useRef(null)
  const dirty = draft && JSON.stringify(result) !== JSON.stringify(draft.result || null)
  const recovery = ['saving', 'save_unknown', 'restoring'].includes(draft?.status)
  useUnsavedWork(Boolean(dirty) || busy || refreshPending || recovery)
  const work = busy ? 'working' : recovery ? 'recovery' : dirty ? 'editing' : null
  useEffect(() => { onWorkChange?.(work) }, [onWorkChange, work])
  async function list(reset = true) {
    const page = reset ? 1 : draftPage + 1
    setLoadingList(true)
    try {
      const data = await campusData(page === 1 ? '/imports' : `/imports?page=${page}&limit=20`)
      setDrafts((current) => reset ? data.items : [...current, ...data.items.filter((row) => !current.some((old) => old.id === row.id))])
      setDraftTotal(data.total ?? data.items.length); setDraftPage(data.page || page)
    } finally { setLoadingList(false) }
  }
  useEffect(() => { list().catch(setError) }, [])
  useEffect(() => { if (initialDraftId) open(initialDraftId) }, [initialDraftId])
  useEffect(() => { if (openRequest) setExpanded(true) }, [openRequest])
  function receive(data) {
    if (data.id !== draft?.id) confirmation.current = null
    setDraft(data); setResult(data.result || null); setDecisions({})
    const defaultResume = data.resumeId || (data.resumeChoices?.length === 1 ? data.resumeChoices[0].id : data.resumeChoices?.length > 1 ? '__new__' : '')
    setResumeId(defaultResume)
    setResumeTitle(data.resumeTitle || data.filename?.replace(/\.[^.]+$/, '') || '导入的简历')
  }
  function canLeave() { return !dirty || window.confirm('放弃这次尚未保存的结果修改？原件和服务器上的整理结果仍保留。') }
  async function open(id) {
    if (!canLeave()) return
    setBusy(true); setError(null); setNote('')
    try { receive(await campusData(`/imports/${id}`)) } catch (err) { setError(err) } finally { setBusy(false) }
  }
  async function upload(file) {
    if (!file || busy || disabled || !canLeave()) return
    const type = TYPES[file.name.split('.').pop().toLowerCase()]
    if (!type) { setNote('只接受 PDF（含扫描版）、DOCX、PNG、JPEG 或 WEBP。'); return }
    if (file.size > 10 * 1024 * 1024) { setNote('文件超过 10MB，请压缩后再上传。'); return }
    setBusy(true); setError(null); setNote('正在收取文件…')
    try {
      const data = (await campusFetch('/api/campus/imports', { method: 'POST', headers: { 'Content-Type': type, 'X-File-Name': encodeURIComponent(file.name) }, body: file })).data
      receive(data); setNote('原件已收好，正在整理。')
      if (!data.result && ['received', 'parsed'].includes(data.status) && data.canContinue) receive(await campusData(`/imports/${data.id}/continue`, { method: 'POST' }))
      setNote(''); await list()
    } catch (err) { setError(err); setNote('如果服务器已收下文件，可从下方导入记录继续，不必重复上传。'); list().catch(() => {}) }
    finally { setBusy(false) }
  }
  // In profile mode onSaved must reject if the canonical profile could not be loaded.
  async function refreshProfile() {
    try { await onSaved?.(); setRefreshPending(false); return true }
    catch { setRefreshPending(true); return false }
  }
  async function retryProfileRefresh() {
    if (busy) return
    setBusy(true)
    try {
      if (await refreshProfile()) onMutationChange?.(false)
    } finally { setBusy(false) }
  }
  async function act(action, body) {
    if (busy || !draft) return
    setBusy(true); onMutationChange?.(true); setError(null); setNote('')
    if (action === 'confirm' && body) confirmation.current = body
    let refreshed = true
    try {
      const submitted = action === 'confirm' ? body || confirmation.current : body
      const payload = await campusFetch(`/api/campus/imports/${draft.id}/${action}`, { method: 'POST', ...(submitted ? { body: JSON.stringify(submitted) } : {}) })
      receive({ ...payload.data, saved: payload.saved ?? payload.data?.saved, cachePending: payload.cachePending ?? payload.data?.cachePending })
      if (profileMode ? (action === 'confirm' && payload.saved) || (action === 'restore' && payload.restored) : payload.saved || action === 'restore') {
        setNote(action === 'restore' ? payload.cachePending ? '内容已恢复，缓存刷新尚未完成。' : '已恢复导入前的内容。' : payload.cachePending ? '资料已保存，缓存刷新尚未完成。无需再次保存。' : '档案与简历已保存。')
        if (profileMode) refreshed = await refreshProfile()
        else await onSaved?.()
      }
      if (profileMode) await list().catch(setError)
      else await list()
    } catch (err) {
      setError(err)
      if (action === 'confirm' || action === 'restore') {
        try {
          const current = await campusData(`/imports/${draft.id}`)
          if (current.frozen || current.saved || ['saving', 'save_unknown', 'restoring', 'restored'].includes(current.status) || (profileMode && current.status === 'saved')) {
            receive(current)
            if (profileMode) {
              if (action === 'confirm' ? current.status === 'saved' : current.status === 'restored') {
                setError(null)
                refreshed = await refreshProfile()
              }
            } else if (current.saved || current.status === 'restored') await onSaved?.()
          } else {
            setDraft(current)
            confirmation.current = null
          }
        } catch {
          setDraft((current) => ({ ...current, frozen: true, status: action === 'restore' ? 'restoring' : 'save_unknown', saved: action === 'restore', canContinue: true, phase: action === 'restore' ? '恢复结果未知，可以继续恢复' : '保存结果未知' }))
        }
      }
    } finally { setBusy(false); if (refreshed) onMutationChange?.(false) }
  }
  async function discard() {
    if (!window.confirm('丢弃这份导入的原件、提取文字和整理结果？已保存到档案与简历的内容不会因此删除。')) return
    setBusy(true); setError(null)
    try { await campusData(`/imports/${draft.id}`, { method: 'DELETE' }); setDraft(null); setResult(null); await list() } catch (err) { setError(err) } finally { setBusy(false) }
  }
  async function source() {
    setError(null)
    try { downloadBlob(await campusFetch(`/api/campus/imports/${draft.id}/source`, { responseType: 'blob' }), draft.filename || draft.originalName || `导入原件.${draft.kind || 'pdf'}`) } catch (err) { setError(err) }
  }
  const saved = draft?.saved || draft?.status === 'saved'
  return <section className={onViewResumes ? 'campus-form' : 'campus-panel campus-form'}>{!onViewResumes && <button type="button" aria-expanded={expanded || Boolean(draft)} disabled={Boolean(draft)} onClick={() => setExpanded((value) => !value)}>导入简历{draftTotal ? ` · ${draftTotal} 份记录` : ''}</button>}
    <div hidden={!onViewResumes && !expanded && !draft}>
      <p>支持文字型或扫描版 PDF（扫描识别最多 5 页）、DOCX 和图片。</p>
      <p className="resume-label-hint">Word 文档就是 DOCX。上传后只会生成待核对草稿，不会自动覆盖你原来的简历；识别错的地方可以随时手动改。</p>
      <div className={`campus-upload-zone${dragOver ? ' is-dragover' : ''}`} onDragOver={(event) => { event.preventDefault(); if (!disabled && !busy) setDragOver(true) }} onDragLeave={() => setDragOver(false)} onDrop={(event) => { event.preventDefault(); setDragOver(false); if (!disabled && !busy) upload(event.dataTransfer.files?.[0]) }}>
        <label className="campus-upload-label">
          <span className="campus-upload-head">
            <span className="campus-upload-icon" aria-hidden="true"><UploadCloudArt /></span>
            <span className="campus-upload-title">上传已有简历</span>
          </span>
          <input className="campus-file-input" type="file" accept=".pdf,.docx,image/png,image/jpeg,image/webp" disabled={disabled || busy} onChange={(event) => { upload(event.target.files?.[0]); event.target.value = '' }} />
        </label>
        <p className="campus-upload-hint">点击按钮选择文件，或将 PDF / DOCX / 图片直接拖入此处（单文件不超过 10MB）。</p>
      </div>
    </div>
    <RequestError error={error} onRetry={() => list().catch(setError)} />{note && <p role="status">{note}</p>}{busy && !draft && <p role="status">正在处理导入，请保留页面…</p>}
    {refreshPending && <div className="campus-actions"><p role="alert">导入或恢复已完成，但档案页面刷新失败。请只刷新档案，无需再次导入。</p><button type="button" disabled={busy} onClick={retryProfileRefresh}>只重试刷新档案</button></div>}
    {draft && <><ImportConfirm key={draft.id} profileMode={profileMode} draft={draft} result={result} onChange={setResult} decisions={decisions} onDecision={(id, value) => setDecisions((current) => ({ ...current, [id]: value }))} resumeId={resumeId} onResume={(id) => { setResumeId(id); if (id === '__new__') setResumeTitle(draft.filename?.replace(/\.[^.]+$/, '') || '新导入的简历'); else setResumeTitle(draft.resumeChoices.find((row) => row.id === id)?.title || '') }} resumeTitle={resumeTitle} onTitle={setResumeTitle} onSave={(skipIssues) => { const creatingNew = resumeId === '__new__' || !resumeId; act('confirm', { result, decisions, ...(creatingNew ? { ...(draft.resumeChoices?.length ? { createNew: true } : {}), resumeTitle: resumeTitle.trim() || '导入的简历' } : { resumeId }), skipIssues }) }} onContinue={() => { if (draft.status === 'save_unknown' || draft.status === 'saving') act('confirm'); else if (canLeave()) act('continue') }} onSource={source} busy={busy} disabled={disabled} />
      {draft.changes?.length > 0 && (!profileMode || (saved && draft.status !== 'restoring')) && <details><summary>这次保存改了什么</summary><ul>{draft.changes.map((change, index) => <li key={index}>{({ profile: '基本档案', student: '成长材料', resume: '简历' })[change.kind] || change.kind}：{change.changed ? change.created ? '新建' : '补充内容' : '保留原内容'}</li>)}</ul></details>}
      {profileMode && saved && !busy && !refreshPending && draft.status !== 'restoring' && <div className="campus-actions"><Link to="/profile">查看个人档案</Link><Link to="/profile?view=experiences">查看经历与想法</Link><Link to="/profile?view=skills">查看技能与其他材料</Link></div>}
      {saved && <div className="campus-actions">{onViewResumes ? <button type="button" onClick={onViewResumes}>去看简历</button> : <Link to="/resume">去看简历</Link>}<Link to="/interview">继续准备面试</Link><button type="button" disabled={busy || disabled} onClick={() => { if (window.confirm('恢复这次导入前的内容？如果之后有人工修改，系统会拒绝覆盖。')) act('restore') }}>恢复导入前的版本</button></div>}
      {draft.cachePending && <button type="button" disabled={busy || disabled} onClick={() => act('cache')}>只重试刷新缓存</button>}
      <div className="campus-actions"><button type="button" disabled={busy || !dirty} onClick={() => { if (canLeave()) setResult(draft.result || null) }}>放弃本次结果编辑</button><button type="button" disabled={busy || disabled} onClick={discard}>丢弃这份导入与原件</button></div>
    </>}
    <details open={!draft && draftTotal > 0}><summary>{draftTotal > 0 ? `导入记录（${draftTotal}）` : '导入记录（暂无）'}</summary><button type="button" disabled={busy || loadingList} onClick={() => list().catch(setError)}>刷新记录</button><ul>{drafts.map((row) => <li key={row.id}><button type="button" disabled={busy || disabled} onClick={() => open(row.id)}>{row.filename || row.resumeTitle || '已有材料'} · {row.phase || row.status}</button></li>)}</ul>{drafts.length < draftTotal && <button type="button" disabled={busy || loadingList} onClick={() => list(false).catch(setError)}>{loadingList ? '正在加载…' : '加载更多导入记录'}</button>}</details>
  </section>
}
