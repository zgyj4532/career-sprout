import { Fragment, forwardRef } from 'react'
import { buildQrSvgData } from './editorialQr'
import { tokenizeEditorialInline } from './editorialMarkdownParser'
import './EditorialBuilderSheet.css'

export function EditorialInlineText({ text }) {
  const tokens = tokenizeEditorialInline(text)
  return (
    <>
      {tokens.map((tok, idx) => {
        if (tok.type === 'code') return <code key={idx} className="eb-code">{tok.value}</code>
        if (tok.type === 'bold') return <strong key={idx}>{tok.value}</strong>
        return <Fragment key={idx}>{tok.value}</Fragment>
      })}
    </>
  )
}

function GeometricAvatar({ initials = '知行', accent = '#1e3a8a' }) {
  return (
    <svg viewBox="0 0 76 76" xmlns="http://www.w3.org/2000/svg" role="img" aria-label={`${initials} 头像徽章`}>
      <defs>
        <linearGradient id="ebAvatarGrad" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor={accent} />
          <stop offset="100%" stopColor="#0f766e" />
        </linearGradient>
      </defs>
      <rect width="76" height="76" fill="#eff6ff" />
      <circle cx="62" cy="14" r="24" fill="#dbeafe" opacity="0.7" />
      <circle cx="14" cy="64" r="22" fill="#ccfbf1" opacity="0.7" />
      <rect x="11" y="11" width="54" height="54" rx="12" fill="url(#ebAvatarGrad)" />
      <text
        x="38"
        y="44"
        textAnchor="middle"
        fill="#ffffff"
        fontSize="19"
        fontWeight="800"
        fontFamily="Inter, 'PingFang SC', 'Microsoft YaHei', sans-serif"
      >
        {String(initials).slice(0, 3)}
      </text>
    </svg>
  )
}

export function EditorialSectionBlock({ section }) {
  if (!section) return null
  const entries = Array.isArray(section.entries) ? section.entries : []
  const bullets = Array.isArray(section.bullets) ? section.bullets : []
  const stackGrid = Array.isArray(section.stackGrid) ? section.stackGrid : []
  if (!entries.length && !bullets.length && !stackGrid.length) return null

  return (
    <section className="eb-section">
      <div className="eb-section-head">
        <h2 className="eb-section-title">{section.title}</h2>
        {section.enTitle && <span className="eb-section-en">{section.enTitle}</span>}
      </div>

      {entries.map((entry, idx) => (
        <article className="eb-entry" key={`${entry.title}-${idx}`}>
          <div className="eb-entry-head">
            <div className="eb-entry-title-group">
              <span className="eb-entry-title">{entry.title}</span>
              {entry.subtitle && (
                <>
                  <span className="eb-entry-sep">|</span>
                  <span className="eb-entry-sub">{entry.subtitle}</span>
                </>
              )}
              {(entry.pills || []).map((pill, pIdx) => (
                <span key={`${pill.text}-${pIdx}`} className={`eb-pill eb-pill-${pill.tone || 'blue'}`}>
                  {pill.text}
                </span>
              ))}
            </div>
            {entry.date && <span className="eb-entry-date">{entry.date}</span>}
          </div>
          {Array.isArray(entry.bullets) && entry.bullets.length > 0 && (
            <ul className="eb-bullets">
              {entry.bullets.map((b, bIdx) => (
                <li key={bIdx}><EditorialInlineText text={b} /></li>
              ))}
            </ul>
          )}
        </article>
      ))}

      {bullets.length > 0 && (
        <ul className="eb-bullets">
          {bullets.map((b, bIdx) => (
            <li key={bIdx}><EditorialInlineText text={b} /></li>
          ))}
        </ul>
      )}

      {bullets.length > 0 && stackGrid.length > 0 && <hr className="eb-stack-divider" />}

      {stackGrid.length > 0 && (
        <div className="eb-stack-grid">
          {stackGrid.map((row, sIdx) => (
            <div className="eb-stack-item" key={`${row.label}-${sIdx}`}>
              <strong>{row.label}：</strong>
              <EditorialInlineText text={row.items} />
            </div>
          ))}
        </div>
      )}
    </section>
  )
}

const EditorialBuilderSheet = forwardRef(function EditorialBuilderSheet(
  { model, accentColor, customBodyNodes = null, className = '' },
  ref,
) {
  if (!model || !model.header) return null
  const { header, summary, metrics = [], sections = [] } = model
  const qrSvg = header.qr?.url ? buildQrSvgData(header.qr.url) : null
  const sheetStyle = accentColor ? { '--eb-section-bar': accentColor } : undefined

  return (
    <article
      ref={ref}
      className={`eb-sheet resume-export-root${className ? ` ${className}` : ''}`}
      style={sheetStyle}
      aria-label={`${header.name} 简历预览`}
    >
      <header className={`eb-header${qrSvg ? '' : ' eb-header-no-qr'}`}>
        <div className="eb-avatar-wrap">
          {header.avatarUrl ? (
            <img src={header.avatarUrl} alt={`${header.name} 头像`} />
          ) : (
            <GeometricAvatar initials={header.avatarInitials || header.name} accent={accentColor || '#1e3a8a'} />
          )}
        </div>

        <div className="eb-header-main">
          <div className="eb-identity-row">
            <h1 className="eb-name">{header.name}</h1>
            {header.handle && <span className="eb-pill eb-pill-handle">{header.handle}</span>}
            {header.badge && <span className="eb-pill eb-pill-slate">{header.badge}</span>}
          </div>
          {header.tagline && <div className="eb-tagline">{header.tagline}</div>}
          {(header.metaLines || []).map((row, rIdx) => (
            <div className="eb-meta-line" key={rIdx}>
              {row.map((item, iIdx) => (
                <Fragment key={`${item.label}-${iIdx}`}>
                  {iIdx > 0 && ' | '}
                  {item.label && <><strong>{item.label}:</strong>{' '}</>}
                  {item.href ? (
                    <a className={item.mono ? 'eb-mono' : undefined} href={item.href} target="_blank" rel="noreferrer">
                      {item.value}
                    </a>
                  ) : (
                    <span className={item.mono ? 'eb-mono' : undefined}>{item.value}</span>
                  )}
                </Fragment>
              ))}
            </div>
          ))}
        </div>

        {qrSvg && header.qr && (
          <a className="eb-qr-card" href={header.qr.url} target="_blank" rel="noreferrer" title="扫码访问开源与工程档案">
            <svg viewBox={qrSvg.viewBox} width="58" height="58" xmlns="http://www.w3.org/2000/svg" shapeRendering="crispEdges">
              <rect x="-1" y="-1" width={qrSvg.size + 2} height={qrSvg.size + 2} fill="#ffffff" />
              <path fill="#0f172a" d={qrSvg.pathD} />
            </svg>
            <div className="eb-qr-text">
              <span className="eb-qr-title">{header.qr.title}</span>
              <span className="eb-qr-sub">{header.qr.subtitle}</span>
              <span className="eb-qr-link">{header.qr.label}</span>
            </div>
          </a>
        )}
      </header>

      {summary && (
        <section className="eb-summary-box">
          <EditorialInlineText text={summary} />
        </section>
      )}

      {metrics.length > 0 && (
        <section
          className="eb-metrics-strip"
          style={metrics.length < 4 ? { gridTemplateColumns: `repeat(${metrics.length}, minmax(0, 1fr))` } : undefined}
        >
          {metrics.map((m, idx) => (
            <div className="eb-metric-item" key={`${m.value}-${idx}`}>
              <div className={`eb-metric-val eb-val-${m.tone || 'blue'}`}>{m.value}</div>
              {m.desc && <div className="eb-metric-desc">{m.desc}</div>}
            </div>
          ))}
        </section>
      )}

      {customBodyNodes || sections.map((sec) => <EditorialSectionBlock key={sec.id} section={sec} />)}
    </article>
  )
})

export default EditorialBuilderSheet
