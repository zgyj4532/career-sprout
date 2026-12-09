/**
 * Safe Markdown / Plain-Text -> EditorialSheetModel Parser & Inline Tokenizer.
 *
 * Security & Honesty Contracts:
 * 1. Never uses dangerouslySetInnerHTML; inline `code` and **bold** produce plain React descriptors.
 * 2. Explicitly guards against `profile === null` (per campus component-guidelines.md).
 * 3. Never fabricates 0-metrics, fake stars, or placeholder QR codes when absent from user text/profile.
 */

const SECTION_EN_MAP = [
  [/AI|智能体|系统工程|核心项目|项目经/, 'PROJECTS & ENGINEERING SYSTEMS'],
  [/实习|工作|商业|生态|任职|社团|校园/, 'EXPERIENCE & LEADERSHIP'],
  [/教育|学校|学历/, 'EDUCATION & HONORS'],
  [/技能|技术栈|方法论|工具/, 'METHODOLOGY & CORE TECH STACK'],
  [/总结|简介|关于|个人/, 'EXECUTIVE SUMMARY'],
]

function inferEnglishSubtitle(cnTitle) {
  const clean = String(cnTitle || '').trim()
  for (const [pattern, en] of SECTION_EN_MAP) {
    if (pattern.test(clean)) return en
  }
  return 'EXPERIENCE & HIGHLIGHTS'
}

/**
 * Tokenizes a single line into safe inline segments:
 *   [{ type: 'text' | 'bold' | 'code', value: string }]
 */
export function tokenizeEditorialInline(input) {
  const source = String(input ?? '')
  if (!source) return []
  const tokens = []
  const pattern = /(`[^`\n]+`|\*\*[^*\n]+\*\*)/g
  let lastIndex = 0
  let match = pattern.exec(source)
  while (match !== null) {
    if (match.index > lastIndex) {
      tokens.push({ type: 'text', value: source.slice(lastIndex, match.index) })
    }
    const raw = match[0]
    if (raw.startsWith('`') && raw.endsWith('`')) {
      tokens.push({ type: 'code', value: raw.slice(1, -1) })
    } else if (raw.startsWith('**') && raw.endsWith('**')) {
      tokens.push({ type: 'bold', value: raw.slice(2, -2) })
    } else {
      tokens.push({ type: 'text', value: raw })
    }
    lastIndex = match.index + raw.length
    match = pattern.exec(source)
  }
  if (lastIndex < source.length) {
    tokens.push({ type: 'text', value: source.slice(lastIndex) })
  }
  return tokens
}

function parsePillTokens(segment) {
  const pills = []
  const rx = /\[(?:(blue|teal|amber|slate|蓝|青|琥珀|灰):)?([^\]]+)\]/gi
  let m = rx.exec(segment)
  while (m !== null) {
    const rawTone = (m[1] || 'blue').toLowerCase()
    const toneMap = {
      blue: 'blue', '蓝': 'blue',
      teal: 'teal', '青': 'teal',
      amber: 'amber', '琥珀': 'amber',
      slate: 'slate', '灰': 'slate',
    }
    const text = m[2].trim()
    if (text) pills.push({ text, tone: toneMap[rawTone] || 'blue' })
    m = rx.exec(segment)
  }
  return pills
}

function looksLikeDateRange(str) {
  return /\b20\d{2}\b|至今|现在|Present/i.test(str) && str.length <= 32
}

function parseEntryHeading(rawHeading) {
  const parts = rawHeading.split('|').map((s) => s.trim()).filter(Boolean)
  if (parts.length === 1) {
    return { title: parts[0], subtitle: '', pills: [], date: '' }
  }
  const title = parts[0]
  let subtitle = ''
  let date = ''
  const pills = []

  for (let i = 1; i < parts.length; i += 1) {
    const seg = parts[i]
    const segPills = parsePillTokens(seg)
    if (segPills.length > 0) {
      pills.push(...segPills)
    } else if (!date && i === parts.length - 1 && looksLikeDateRange(seg)) {
      date = seg
    } else if (!subtitle) {
      subtitle = seg
    } else if (!date && looksLikeDateRange(seg)) {
      date = seg
    } else {
      subtitle = `${subtitle} · ${seg}`
    }
  }
  return { title, subtitle, pills, date }
}

function parseContactItems(rawLine) {
  return rawLine
    .split('|')
    .map((chunk) => chunk.trim())
    .filter(Boolean)
    .map((chunk) => {
      const idx = chunk.indexOf(':') !== -1 ? chunk.indexOf(':') : chunk.indexOf('：')
      if (idx > 0 && idx < 18) {
        const label = chunk.slice(0, idx).trim()
        const value = chunk.slice(idx + 1).trim()
        let href
        if (/^https?:\/\//i.test(value)) href = value
        else if (/^github\.com\//i.test(value)) href = `https://${value}`
        else if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) href = `mailto:${value}`
        return { label, value, ...(href ? { href } : {}), mono: Boolean(href || /github|@|\.com|\.cn/i.test(value)) }
      }
      return { label: '', value: chunk, mono: false }
    })
}

export function parseMarkdownToEditorialModel({ title = '', jobRole = '', text = '', material = null } = {}) {
  const safeProfile = material && typeof material === 'object' && material.profile && typeof material.profile === 'object'
    ? material.profile
    : {}

  const rawText = String(text ?? '').trim()
  const lines = rawText ? rawText.split(/\r?\n/) : []
  const hasExplicitHeadings = lines.some((l) => /^#{2,3}\s+/.test(l.trim()))

  let name = ''
  let handle = ''
  let badge = ''
  let tagline = String(jobRole || '').trim()
  const metaLines = []
  let qr = null
  const summaryParts = []
  const metrics = []
  const sections = []

  let currentSection = null
  let currentEntry = null
  let inHeaderZone = true

  const ensureSection = (secTitle = '核心经历与项目实践', enTitle = '') => {
    if (!currentSection) {
      currentSection = {
        id: `sec-${sections.length + 1}`,
        title: secTitle,
        enTitle: enTitle || inferEnglishSubtitle(secTitle),
        entries: [],
        bullets: [],
        stackGrid: [],
      }
      sections.push(currentSection)
    }
    return currentSection
  }

  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i].trim()
    if (!line) continue

    // 1. Top H1: # Name | handle | badge
    if (inHeaderZone && /^#\s+/.test(line)) {
      const h1Parts = line.replace(/^#\s+/, '').split('|').map((s) => s.trim()).filter(Boolean)
      name = h1Parts[0] || ''
      handle = h1Parts[1] || ''
      badge = h1Parts[2] || ''
      continue
    }

    // 2. Metric line: - [指标] 120+ PRs | 说明 | blue
    const metricMatch = /^[-*·]\s*\[(?:指标|metric)\]\s*(.+)$/i.exec(line)
    if (metricMatch) {
      const mParts = metricMatch[1].split('|').map((s) => s.trim())
      if (mParts[0]) {
        const toneRaw = (mParts[2] || '').toLowerCase()
        const validTone = ['blue', 'teal', 'amber', 'dark'].includes(toneRaw)
          ? toneRaw
          : ['blue', 'teal', 'amber', 'dark'][metrics.length % 4]
        metrics.push({
          value: mParts[0],
          desc: mParts[1] || '',
          tone: validTone,
        })
      }
      continue
    }

    // 3. Header metadata / QR lines before first H2
    if (inHeaderZone && /^[-*·]\s*(联系|Contact)\s*[:：]/i.test(line)) {
      const items = parseContactItems(line.replace(/^[-*·]\s*(?:联系|Contact)\s*[:：]\s*/i, ''))
      if (items.length) metaLines.push(items)
      continue
    }
    if (inHeaderZone && /^[-*·]\s*(代表工程|代表项目|作品|Portfolio|Projects)\s*[:：]/i.test(line)) {
      const val = line.replace(/^[-*·]\s*(?:代表工程|代表项目|作品|Portfolio|Projects)\s*[:：]\s*/i, '').trim()
      if (val) metaLines.push([{ label: '代表工程', value: val, mono: true }])
      continue
    }
    if (inHeaderZone && /^[-*·]\s*(二维码|QR)\s*[:：]/i.test(line)) {
      const qParts = line.replace(/^[-*·]\s*(?:二维码|QR)\s*[:：]\s*/i, '').split('|').map((s) => s.trim())
      const url = qParts[0] || ''
      if (/^https?:\/\//i.test(url)) {
        const shortLabel = url.replace(/^https?:\/\/(www\.)?/i, '').slice(0, 22)
        qr = {
          url,
          title: qParts[1] || '开源与作品档案',
          subtitle: qParts[2] || '扫码查看工程主页',
          label: qParts[3] || shortLabel,
        }
      }
      continue
    }

    // 4. Blockquote summary: > ...
    if (/^>\s*/.test(line)) {
      summaryParts.push(line.replace(/^>\s*/, '').trim())
      continue
    }

    // 5. H2 Section: ## Title | EN_TITLE
    if (/^##\s+/.test(line)) {
      inHeaderZone = false
      currentEntry = null
      const h2Raw = line.replace(/^##\s+/, '').trim()
      const [cn, en] = h2Raw.split('|').map((s) => s.trim())
      if (/^(个人简介|个人总结|Summary|About)$/i.test(cn)) {
        currentSection = { id: '__summary_sec__', isSummaryOnly: true }
      } else {
        currentSection = {
          id: `sec-${sections.length + 1}`,
          title: cn,
          enTitle: en || inferEnglishSubtitle(cn),
          entries: [],
          bullets: [],
          stackGrid: [],
        }
        sections.push(currentSection)
      }
      continue
    }

    // 6. H3 Entry: ### Project | Subtitle | [blue:Tag] | 2026.01 - 2026.06
    if (/^###\s+/.test(line)) {
      inHeaderZone = false
      const sec = ensureSection()
      const parsedEntry = parseEntryHeading(line.replace(/^###\s+/, '').trim())
      currentEntry = { ...parsedEntry, bullets: [] }
      sec.entries.push(currentEntry)
      continue
    }

    // 7. Tech stack grid row: - [技术栈] 类别：内容
    const stackMatch = /^[-*·]\s*\[(?:技术栈|stack)\]\s*(.+)$/i.exec(line)
    if (stackMatch) {
      inHeaderZone = false
      const sec = ensureSection('工程素养与核心技术栈', 'METHODOLOGY & CORE STACK')
      const rawStack = stackMatch[1].trim()
      const sepIdx = rawStack.indexOf('：') !== -1 ? rawStack.indexOf('：') : rawStack.indexOf(':')
      if (sepIdx > 0) {
        sec.stackGrid.push({
          label: rawStack.slice(0, sepIdx).trim(),
          items: rawStack.slice(sepIdx + 1).trim(),
        })
      } else {
        sec.stackGrid.push({ label: '核心技术', items: rawStack })
      }
      continue
    }

    // 8. Bullet line: - ... / * ... / · ...
    if (/^[-*·•]\s+/.test(line)) {
      const bulletBody = line.replace(/^[-*·•]\s+/, '').trim()
      if (!bulletBody) continue
      if (currentSection?.isSummaryOnly) {
        summaryParts.push(bulletBody)
      } else if (currentEntry) {
        currentEntry.bullets.push(bulletBody)
      } else {
        inHeaderZone = false
        ensureSection().bullets.push(bulletBody)
      }
      continue
    }

    // 9. Plain paragraph line
    if (currentSection?.isSummaryOnly) {
      summaryParts.push(line)
    } else if (inHeaderZone && name && !tagline && summaryParts.length === 0 && sections.length === 0) {
      tagline = line
    } else if (inHeaderZone && !name && i === 0 && line.length <= 40 && !/[。；;.!?]/.test(line)) {
      name = line
    } else if (currentEntry) {
      currentEntry.bullets.push(line)
    } else if (inHeaderZone && hasExplicitHeadings && summaryParts.length === 0 && line.length <= 260) {
      summaryParts.push(line)
    } else {
      inHeaderZone = false
      ensureSection().bullets.push(line)
    }
  }

  // Fallback header enrichment from authenticated /me profile (null-safe, zero fabrication)
  const fallbackName = String(safeProfile.fullName || safeProfile.name || '').trim()
    || String(title || '').trim()
    || '未命名简历'
  const resolvedName = name || fallbackName

  if (metaLines.length === 0) {
    const autoRow = []
    if (safeProfile.email) autoRow.push({ label: 'Email', value: String(safeProfile.email), href: `mailto:${safeProfile.email}`, mono: true })
    if (safeProfile.phone) autoRow.push({ label: '电话', value: String(safeProfile.phone), mono: true })
    if (safeProfile.github) {
      const gh = String(safeProfile.github).trim()
      const ghHref = /^https?:\/\//i.test(gh) ? gh : `https://github.com/${gh.replace(/^@/, '')}`
      autoRow.push({ label: 'GitHub', value: gh, href: ghHref, mono: true })
      if (!qr && ghHref.length <= 78) {
        qr = { url: ghHref, title: 'GitHub 主页', subtitle: '扫码查看开源仓库', label: ghHref.replace(/^https?:\/\//i, '').slice(0, 22) }
      }
    }
    const eduList = Array.isArray(safeProfile.education) ? safeProfile.education : []
    if (eduList[0]?.institution || eduList[0]?.school) {
      const school = eduList[0].institution || eduList[0].school
      const major = eduList[0].field || eduList[0].major || eduList[0].degree || ''
      autoRow.push({ label: '院校', value: [school, major].filter(Boolean).join(' · '), mono: false })
    }
    if (autoRow.length > 0) metaLines.push(autoRow)
  }

  if (!badge && safeProfile.location) {
    badge = String(safeProfile.location).trim()
  }

  const initials = resolvedName.replace(/\s+/g, '').slice(-2) || '简历'

  return {
    header: {
      name: resolvedName,
      handle,
      badge,
      tagline,
      metaLines: metaLines.slice(0, 2),
      avatarInitials: initials,
      qr,
    },
    summary: summaryParts.length > 0 ? summaryParts.join(' ') : null,
    metrics: metrics.slice(0, 4),
    sections: sections.filter((s) => (s.entries && s.entries.length > 0) || (s.bullets && s.bullets.length > 0) || (s.stackGrid && s.stackGrid.length > 0)),
    missingHints: {
      hasMetrics: metrics.length > 0,
      hasQr: Boolean(qr),
      hasStructuredEntries: sections.some((s) => s.entries && s.entries.length > 0),
    },
  }
}
