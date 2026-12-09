import sheetCss from './EditorialBuilderSheet.css?raw'

function escapeHtml(text) {
  return String(text || '职芽高密度技术简历').replace(/[&<>"']/g, (ch) => (
    { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]
  ))
}

export function buildEditorialPrintHtml(sheetOuterHtml, docTitle = '职芽高密度技术简历') {
  return `<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8" />
  <title>${escapeHtml(docTitle)}</title>
  <style>
    ${sheetCss}
    @page {
      size: A4 portrait;
      margin: 0;
    }
    html, body {
      margin: 0;
      padding: 0;
      background: #ffffff;
      -webkit-print-color-adjust: exact;
      print-color-adjust: exact;
    }
    @media print {
      .eb-sheet {
        zoom: 0.8267;
        margin: 0;
        box-shadow: none;
        border-radius: 0;
      }
    }
  </style>
</head>
<body>${sheetOuterHtml}</body>
</html>`
}

export function printEditorialSheetElement(sheetElement, docTitle = '职芽高密度技术简历') {
  if (!sheetElement || typeof document === 'undefined') return false

  let frame = document.getElementById('eb-isolated-print-frame')
  if (!frame) {
    frame = document.createElement('iframe')
    frame.id = 'eb-isolated-print-frame'
    frame.title = '简历单页 A4 打印画布'
    frame.setAttribute('aria-hidden', 'true')
    frame.style.position = 'fixed'
    frame.style.right = '0'
    frame.style.bottom = '0'
    frame.style.width = '0'
    frame.style.height = '0'
    frame.style.border = '0'
    frame.style.opacity = '0'
    frame.style.pointerEvents = 'none'
    document.body.appendChild(frame)
  }

  const html = buildEditorialPrintHtml(sheetElement.outerHTML, docTitle)
  const doc = frame.contentDocument || frame.contentWindow?.document
  if (!doc || !frame.contentWindow) return false

  doc.open()
  doc.write(html)
  doc.close()

  const win = frame.contentWindow
  const trigger = () => {
    win.focus()
    win.print()
  }

  if (doc.readyState === 'complete') {
    trigger()
  } else {
    frame.onload = trigger
  }
  return true
}
