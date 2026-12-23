import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import EditorialBuilderSheet from '../../shared/resume-editorial/EditorialBuilderSheet'
import {
  EDITORIAL_MARKDOWN_SKELETON,
  EDITORIAL_SHOWCASE_MODEL,
  EDITORIAL_WRITING_GUIDE,
  FRESHMAN_MARKDOWN_SKELETON,
  FRESHMAN_SHOWCASE_MODEL,
} from '../../shared/resume-editorial/editorialShowcaseData'
import { parseMarkdownToEditorialModel } from '../../shared/resume-editorial/editorialMarkdownParser'
import { printEditorialSheetElement } from '../../shared/resume-editorial/editorialPrint'

const SHEET_LOGICAL_WIDTH = 960
const SHEET_SINGLE_PAGE_MAX_HEIGHT = 1357

export default function ResumeTemplateShowcase({
  active = false,
  headingRef,
  title,
  jobRole,
  text,
  material,
  disabled = false,
  onApplySkeleton,
}) {
  const [previewSource, setPreviewSource] = useState('showcase') // 'showcase' | 'mine'
  const [showcaseVariant, setShowcaseVariant] = useState('builder') // 'builder' | 'freshman'
  const [scale, setScale] = useState(1)
  const [sheetHeight, setSheetHeight] = useState(SHEET_SINGLE_PAGE_MAX_HEIGHT)
  const [printMessage, setPrintMessage] = useState('')

  const viewportRef = useRef(null)
  const sheetRef = useRef(null)

  const hasUserText = Boolean(String(text || '').trim())

  const userModel = useMemo(
    () => (active && previewSource === 'mine' ? parseMarkdownToEditorialModel({ title, jobRole, text, material }) : parseMarkdownToEditorialModel({})),
    [active, previewSource, title, jobRole, text, material],
  )

  const showcaseModel = showcaseVariant === 'freshman' ? FRESHMAN_SHOWCASE_MODEL : EDITORIAL_SHOWCASE_MODEL
  const activeModel = previewSource === 'mine' ? userModel : showcaseModel

  useLayoutEffect(() => {
    if (!active) return undefined
    const viewport = viewportRef.current
    const sheet = sheetRef.current
    if (!viewport) return undefined

    const measure = () => {
      const available = viewport.clientWidth
      if (available > 0) {
        const nextScale = Math.min(1, available / SHEET_LOGICAL_WIDTH)
        setScale(nextScale)
      }
      if (sheetRef.current) {
        setSheetHeight(sheetRef.current.offsetHeight || SHEET_SINGLE_PAGE_MAX_HEIGHT)
      }
    }

    measure()
    if (typeof ResizeObserver === 'undefined') {
      window.addEventListener('resize', measure)
      return () => window.removeEventListener('resize', measure)
    }
    const observer = new ResizeObserver(measure)
    observer.observe(viewport)
    if (sheet) observer.observe(sheet)
    return () => observer.disconnect()
  }, [active, previewSource, activeModel])

  useEffect(() => {
    setPrintMessage('')
  }, [previewSource, text])

  function handleApply(variant = showcaseVariant) {
    if (disabled) return
    const hasExistingDraft = Boolean(String(text || '').trim() || String(title || '').trim())
    if (hasExistingDraft && !window.confirm('当前编辑器已有简历草稿。套用写作骨架会替换编辑器中的正文（不会自动覆盖服务器已保存版本），是否继续？')) {
      return
    }
    onApplySkeleton(
      variant === 'freshman' ? FRESHMAN_MARKDOWN_SKELETON : EDITORIAL_MARKDOWN_SKELETON,
      variant,
    )
  }

  function handlePrint() {
    if (!sheetRef.current) return
    const docName = previewSource === 'mine'
      ? (title || userModel.header.name || '职芽简历')
      : showcaseVariant === 'freshman'
        ? '大一大二零实习入门简历范例'
        : '高密度Builder技术简历范例'
    const ok = printEditorialSheetElement(sheetRef.current, docName)
    setPrintMessage(
      ok
        ? '已打开单页 A4 打印面板：目标打印机选择「另存为 PDF」并勾选「背景图形」即可导出。'
        : '当前浏览器未能打开打印面板，请尝试使用桌面浏览器打印。',
    )
  }

  const isOverSinglePage = previewSource === 'mine' && sheetHeight > SHEET_SINGLE_PAGE_MAX_HEIGHT + 16
  const scaledHeight = Math.ceil(sheetHeight * scale)

  return (
    <div className="campus-form resume-template-showcase">
      <div className="campus-panel resume-template-header-card">
        <div className="resume-template-title-row">
          <div>
            <h2 id="resume-heading-templates" tabIndex={-1} ref={headingRef}>
              高密度 Builder 单页 A4 技术简历模板
            </h2>
            <p className="resume-template-lead">
              采用「三栏复合名片 + 3 句定位摘要 + 四宫格量化指标 + 双语分栏 + 黄金四要素句式 + 2×2 技术栈」六层架构，专为技术/研发/开源方向打造高信息密度且零空话的单页 A4 简历。
            </p>
          </div>
        </div>

        <div className="resume-template-freshman-callout">
          <p>
            <strong>大一大二还没有实习或硬核项目？</strong>{' '}
            <span>不用怕！课程小组作业、社团帮忙和会用的日常工具就能写出很靠谱的第一份简历。</span>
          </p>
          <div className="campus-actions">
            <button
              type="button"
              aria-pressed={previewSource === 'showcase' && showcaseVariant === 'freshman'}
              onClick={() => { setPreviewSource('showcase'); setShowcaseVariant(showcaseVariant === 'freshman' ? 'builder' : 'freshman') }}
            >
              {showcaseVariant === 'freshman' ? '切换看：技术进阶 Builder 范例' : '看大一大二零实习范例'}
            </button>
            <button type="button" disabled={disabled} onClick={() => handleApply('freshman')}>
              套用大一零实习入门模板
            </button>
          </div>
        </div>

        <div className="resume-template-toolbar">
          <div className="resume-template-mode-switch" role="group" aria-label="模板预览数据源">
            <button
              type="button"
              aria-pressed={previewSource === 'showcase'}
              onClick={() => setPreviewSource('showcase')}
            >
              查看脱敏标杆范例
            </button>
            <button
              type="button"
              aria-pressed={previewSource === 'mine'}
              onClick={() => setPreviewSource('mine')}
            >
              预览我的当前简历
            </button>
          </div>

          <div className="campus-actions resume-template-actions">
            <button type="button" disabled={disabled} onClick={() => handleApply(showcaseVariant)}>
              套用此模板写作骨架到编辑器
            </button>
            <button
              type="button"
              className="btn-primary"
              disabled={previewSource === 'mine' && !hasUserText}
              onClick={handlePrint}
            >
              打印 / 导出单页 A4 PDF
            </button>
          </div>
        </div>

        {printMessage && <p className="campus-note" role="status">{printMessage}</p>}

        {previewSource === 'mine' && !hasUserText && (
          <p className="campus-note" role="status">
            当前编辑器还没有正文。你可以点击上方「套用此模板写作骨架到编辑器」填入结构化大纲，或先切回「编辑简历」写下真实经历后再预览。
          </p>
        )}

        {previewSource === 'mine' && hasUserText && isOverSinglePage && (
          <p className="campus-note" role="status">
            当前内容高度（约 {Math.round((sheetHeight / SHEET_SINGLE_PAGE_MAX_HEIGHT) * 100)}% 页 A4）已超出单页范围，建议回到编辑器使用「项目栏精简(2行)」或删减次要条目以保持单页质感。
          </p>
        )}

        {previewSource === 'mine' && hasUserText && (!userModel.missingHints.hasMetrics || !userModel.missingHints.hasStructuredEntries) && (
          <p className="resume-label-hint">
            提示：模板不会自动捏造未填写的指标或二维码。如需点亮四宫格战绩条、彩色胶囊标签或作品二维码，可参考下方写作指南或套用模板骨架语法（如 <code>- [指标] 核心数字 | 口径说明</code>、<code>### 项目 | 定位 | [blue:标签] | 时间</code>）。
          </p>
        )}

        <details className="campus-tool resume-template-guide">
          <summary>查看「六层高密度技术简历」文字架构与零空话写作指南</summary>
          <ol className="resume-template-guide-list">
            {EDITORIAL_WRITING_GUIDE.map((item) => (
              <li key={item.layer}>
                <strong>{item.layer}：</strong>
                <span>{item.rule}</span>
              </li>
            ))}
          </ol>
        </details>
      </div>

      {active && !(previewSource === 'mine' && !hasUserText) && (
        <div className="resume-template-stage-outer">
          <div
            className="resume-template-stage-viewport"
            ref={viewportRef}
            style={{
              height: `${scaledHeight}px`,
            }}
          >
            <div
              className="resume-template-stage-scale"
              style={{
                transform: `scale(${scale})`,
              }}
            >
              <EditorialBuilderSheet ref={sheetRef} model={activeModel} />
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
