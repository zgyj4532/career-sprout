import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { campusFetch } from '../api'
import RequestError from './RequestError'

const FOCUSABLE = 'button:not(:disabled), [href], input:not(:disabled), select:not(:disabled), textarea:not(:disabled), [tabindex]:not([tabindex="-1"])'

export default function DiscoveryModal({ open = false, onClose, standalone = false }) {
  const navigate = useNavigate()
  const lock = useRef(false)
  const cardRef = useRef(null)
  const primaryRef = useRef(null)
  const openerRef = useRef(null)
  const busyRef = useRef(false)
  const onCloseRef = useRef(onClose)
  const [savedId, setSavedId] = useState(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(null)

  useEffect(() => { busyRef.current = busy }, [busy])
  useEffect(() => { onCloseRef.current = onClose }, [onClose])

  const visible = standalone || open

  useEffect(() => {
    if (standalone || !open) return undefined
    openerRef.current = document.activeElement instanceof HTMLElement ? document.activeElement : null
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    primaryRef.current?.focus()

    function onKeyDown(event) {
      if (event.key === 'Escape') {
        if (!busyRef.current) {
          event.preventDefault()
          onCloseRef.current?.()
        }
        return
      }
      if (event.key !== 'Tab' || !cardRef.current) return
      const items = Array.from(cardRef.current.querySelectorAll(FOCUSABLE))
      if (!items.length) return
      const first = items[0]
      const last = items[items.length - 1]
      if (event.shiftKey && (document.activeElement === first || !cardRef.current.contains(document.activeElement))) {
        event.preventDefault()
        last.focus()
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault()
        first.focus()
      }
    }

    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('keydown', onKeyDown)
      document.body.style.overflow = previousOverflow
      if (openerRef.current?.isConnected) openerRef.current.focus()
    }
  }, [open, standalone])

  if (!visible) return null

  async function start() {
    if (lock.current) return
    lock.current = true
    setBusy(true)
    setError(null)
    try {
      let destination = savedId
      if (!destination) {
        const result = await campusFetch('/api/interview/discovery/start', {
          method: 'POST',
          body: JSON.stringify({ language: 'zh', questionCount: 8 }),
        })
        destination = result.data.interviewId
        setSavedId(destination)
      }
      navigate(`/interview/session/${destination}`)
    } catch (err) {
      setError(err)
    } finally {
      lock.current = false
      setBusy(false)
    }
  }

  const HeadingTag = standalone ? 'h1' : 'h2'

  const card = (
    <section
      ref={cardRef}
      className="campus-modal-card"
      role={standalone ? undefined : 'dialog'}
      aria-modal={standalone ? undefined : 'true'}
      aria-labelledby="discovery-modal-title"
      onClick={(event) => event.stopPropagation()}
    >
      <div className="campus-modal-top">
        <span className="campus-modal-badge">
          <span className="campus-sprout-dot" aria-hidden="true" />
          轻松聊聊 · 不打能力分
        </span>
        {onClose && (
          <button
            type="button"
            className="campus-modal-close"
            aria-label={standalone ? '返回首页' : '关闭窗口'}
            disabled={busy}
            onClick={onClose}
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
              <path d="M18 6 6 18M6 6l12 12" />
            </svg>
          </button>
        )}
      </div>
      <HeadingTag id="discovery-modal-title" className="campus-modal-title">
        没简历也可以给我讲讲你感兴趣的事
      </HeadingTag>
      <div className="campus-modal-body">
        <p>经历、课程设计、兴趣或还在构思的想法都可以。无需上传材料，也不用先填写档案。</p>
        <p>你可以打字或录音，随时结束。结束后由你决定是否把整理出的资料保存到个人资料。</p>
      </div>
      <RequestError error={error} />
      {error && !savedId && (
        <p className="campus-modal-note">如果刚才的请求没有收到结果，可以先到历史档案查看是否已创建交流，避免重复开始。</p>
      )}
      <div className="campus-modal-cta">
        <button ref={primaryRef} className="primary" type="button" disabled={busy} onClick={start}>
          {busy ? '正在开始…' : savedId ? '进入已创建的交流' : '开始聊聊'}
        </button>
        {!standalone && onClose && (
          <button type="button" disabled={busy} onClick={onClose}>
            稍后再说
          </button>
        )}
      </div>
      <div className="campus-modal-footer">
        <Link className="campus-modal-link" to="/history" onClick={() => !standalone && onClose?.()}>
          查看或继续已有交流
        </Link>
        <Link className="campus-modal-link" to="/interview" onClick={() => !standalone && onClose?.()}>
          准备正式面试
        </Link>
      </div>
    </section>
  )

  if (standalone) {
    return <div className="campus-modal-standalone">{card}</div>
  }

  return (
    <div
      className="campus-modal-backdrop"
      onClick={() => { if (!busy) onClose?.() }}
    >
      {card}
    </div>
  )
}
