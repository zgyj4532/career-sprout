import { describe, expect, it } from 'vitest'
import { buildQrSvgData } from '../editorialQr'
import { EDITORIAL_MARKDOWN_SKELETON, EDITORIAL_SHOWCASE_MODEL } from '../editorialShowcaseData'
import { parseMarkdownToEditorialModel, tokenizeEditorialInline } from '../editorialMarkdownParser'

describe('editorialMarkdownParser & QR core', () => {
  it('tokenizes **bold** and `code` safely without interpreting HTML tags', () => {
    const tokens = tokenizeEditorialInline('实现 `DeepSeekAdapter` 并达成 **38.5% 缩减** <img src=x onerror=alert(1)>')
    expect(tokens).toEqual([
      { type: 'text', value: '实现 ' },
      { type: 'code', value: 'DeepSeekAdapter' },
      { type: 'text', value: ' 并达成 ' },
      { type: 'bold', value: '38.5% 缩减' },
      { type: 'text', value: ' <img src=x onerror=alert(1)>' },
    ])
  })

  it('handles explicit null material and null profile without throwing or fabricating metrics', () => {
    const out = parseMarkdownToEditorialModel({
      title: '后端实习简历',
      jobRole: '后端开发工程师',
      text: '参与校园选课系统重构，优化慢查询并将接口延迟从 420ms 降至 95ms。',
      material: { profile: null },
    })
    expect(out.header.name).toBe('后端实习简历')
    expect(out.header.tagline).toBe('后端开发工程师')
    expect(out.metrics).toEqual([])
    expect(out.header.qr).toBeNull()
    expect(out.sections).toHaveLength(1)
    expect(out.sections[0].bullets[0]).toContain('420ms')
  })

  it('parses the structured 6-layer Markdown skeleton into header, metrics, entries, pills, and stack grid', () => {
    const out = parseMarkdownToEditorialModel({
      title: '草稿',
      jobRole: '',
      text: EDITORIAL_MARKDOWN_SKELETON,
      material: null,
    })
    expect(out.header.name).toBe('你的姓名')
    expect(out.header.handle).toBe('github-id')
    expect(out.header.qr?.url).toBe('https://github.com/your-id')
    expect(out.metrics).toHaveLength(4)
    expect(out.metrics[0].tone).toBe('blue')
    expect(out.sections.length).toBeGreaterThanOrEqual(3)
    expect(out.sections[0].entries[0].pills.map((p) => p.tone)).toEqual(['blue', 'teal'])
    const stackSec = out.sections.find((s) => s.stackGrid && s.stackGrid.length > 0)
    expect(stackSec.stackGrid).toHaveLength(4)
  })

  it('generates deterministic QR SVG paths for valid URLs and rejects empty/oversized inputs', () => {
    const qr = buildQrSvgData('https://github.com/example-campus-builder')
    expect(qr).not.toBeNull()
    expect(qr.size).toBeGreaterThanOrEqual(25)
    expect(qr.pathD).toMatch(/^M\d+,\d+h1v1h-1z/)
    expect(buildQrSvgData('')).toBeNull()
    expect(buildQrSvgData(`https://example.com/${'a'.repeat(90)}`)).toBeNull()
  })

  it('keeps the built-in showcase model completely anonymized', () => {
    const serialized = JSON.stringify(EDITORIAL_SHOWCASE_MODEL)
    expect(serialized).not.toContain('crayzamb')
    expect(serialized).not.toContain('zgyj4532')
    expect(serialized).not.toContain('redspider')
    expect(serialized).not.toContain('hzai.tech')
  })
})
