import { useResume } from '../../../../context/ResumeContext'
import OrderedSections from '../../shared/OrderedSections'
import EditorialBuilderSheet, { EditorialSectionBlock } from '../../../../shared/resume-editorial/EditorialBuilderSheet'
import { COLOR_SWATCHES } from '../../../../data/resumeTemplates'

/**
 * EditorialBuilder — High-density single-page A4 Editorial Builder template
 * (6-layer architecture: 3-column identity + QR card, summary box, metric strip,
 * bilingual left-bar section headers, single-line entry head + semantic pills,
 * and categorized tech-stack matrix). Honors drag-and-drop sectionOrder via OrderedSections.
 */
export default function EditorialBuilder({ accentColorId }) {
  const { personal = {}, experience = [], education = [], projects = [], skills = [], certifications = [] } = useResume()
  const swatch = COLOR_SWATCHES.find((s) => s.id === accentColorId)
  const accentColor = swatch?.value || '#1e3a8a'

  const ghRaw = String(personal.github || '').trim()
  const ghUrl = ghRaw
    ? (/^https?:\/\//i.test(ghRaw) ? ghRaw : `https://github.com/${ghRaw.replace(/^@/, '')}`)
    : (personal.website && /^https?:\/\//i.test(personal.website) ? personal.website : '')
  const ghHandle = ghRaw
    ? ghRaw.replace(/^https?:\/\/(www\.)?github\.com\//i, '').replace(/^@/, '').split('/')[0]
    : ''

  const contactRow = []
  if (personal.email) contactRow.push({ label: 'Email', value: personal.email, href: `mailto:${personal.email}`, mono: true })
  if (personal.phone) contactRow.push({ label: 'Tel', value: personal.phone, mono: true })
  if (ghRaw) contactRow.push({ label: 'GitHub', value: ghRaw.replace(/^https?:\/\//i, ''), href: ghUrl, mono: true })
  if (personal.website && personal.website !== ghUrl) {
    const cleanWeb = String(personal.website)
    const webHref = /^https?:\/\//i.test(cleanWeb) ? cleanWeb : `https://${cleanWeb}`
    contactRow.push({ label: 'Web', value: cleanWeb.replace(/^https?:\/\//i, ''), href: webHref, mono: true })
  }

  const metaLines = []
  if (contactRow.length > 0) metaLines.push(contactRow)
  if (projects.length > 0) {
    metaLines.push([
      {
        label: 'Featured',
        value: projects.slice(0, 4).map((p) => p.title).filter(Boolean).join(' · '),
        mono: true,
      },
    ])
  }

  const skillsByCat = new Map()
  for (const s of skills) {
    if (!s?.name) continue
    const cat = s.category || 'Core Stack'
    if (!skillsByCat.has(cat)) skillsByCat.set(cat, [])
    skillsByCat.get(cat).push(s.name)
  }
  const stackGrid = Array.from(skillsByCat.entries()).slice(0, 6).map(([label, list]) => ({
    label,
    items: list.join('、'),
  }))

  const nodes = {
    summary: null, // Rendered in EditorialBuilderSheet top summary box
    projects: projects.length > 0 ? (
      <EditorialSectionBlock
        section={{
          id: 'projects',
          title: 'Projects & Systems',
          enTitle: 'CORE PROJECTS & ENGINEERING SYSTEMS',
          entries: projects.map((p) => ({
            title: p.title || 'Project',
            subtitle: p.link ? String(p.link).replace(/^https?:\/\//i, '') : '',
            pills: (p.techStack || []).slice(0, 2).map((t, i) => ({ text: t, tone: i === 0 ? 'blue' : 'teal' })),
            date: '',
            bullets: p.description ? String(p.description).split(/\r?\n/).filter(Boolean) : [],
          })),
        }}
      />
    ) : null,
    experience: experience.length > 0 ? (
      <EditorialSectionBlock
        section={{
          id: 'experience',
          title: 'Experience',
          enTitle: 'EXPERIENCE & PRODUCTION DELIVERY',
          entries: experience.map((e) => ({
            title: e.company || e.role || 'Experience',
            subtitle: e.company && e.role ? e.role : '',
            pills: e.location ? [{ text: e.location, tone: 'teal' }] : [],
            date: e.period || '',
            bullets: Array.isArray(e.bullets) ? e.bullets : [],
          })),
        }}
      />
    ) : null,
    education: education.length > 0 ? (
      <EditorialSectionBlock
        section={{
          id: 'education',
          title: 'Education',
          enTitle: 'EDUCATION & ACADEMIC BACKGROUND',
          entries: education.map((ed) => ({
            title: ed.institution || ed.degree || 'Education',
            subtitle: ed.institution && ed.degree ? ed.degree : '',
            pills: ed.location ? [{ text: ed.location, tone: 'slate' }] : [],
            date: ed.period || '',
            bullets: ed.description ? [ed.description] : [],
          })),
        }}
      />
    ) : null,
    skills: stackGrid.length > 0 ? (
      <EditorialSectionBlock
        section={{
          id: 'skills',
          title: 'Skills & Tech Stack',
          enTitle: 'CORE TECH STACK',
          stackGrid,
        }}
      />
    ) : null,
    certifications: certifications.length > 0 ? (
      <EditorialSectionBlock
        section={{
          id: 'certifications',
          title: 'Certifications',
          enTitle: 'CERTIFICATIONS & CREDENTIALS',
          bullets: certifications.map((c) => [c.name, c.issuer, c.year].filter(Boolean).join(' · ')),
        }}
      />
    ) : null,
  }

  const renderCustomSection = (sec) => {
    if (!sec) return null
    const bullets = sec.kind === 'paragraph'
      ? (sec.body ? [sec.body] : [])
      : (Array.isArray(sec.items) ? sec.items.filter(Boolean) : [])
    if (!bullets.length) return null
    return (
      <EditorialSectionBlock
        section={{
          id: sec.id,
          title: sec.title || 'Section',
          enTitle: String(sec.title || 'CUSTOM SECTION').toUpperCase(),
          bullets,
        }}
      />
    )
  }

  const model = {
    header: {
      name: personal.name || 'Candidate',
      handle: ghHandle,
      badge: personal.location || '',
      tagline: personal.title || '',
      metaLines,
      avatarUrl: personal.photo || null,
      avatarInitials: String(personal.name || 'EB').slice(0, 2),
      qr: ghUrl && ghUrl.length <= 78
        ? {
            url: ghUrl,
            title: 'Portfolio / GitHub',
            subtitle: 'Scan to view projects',
            label: ghUrl.replace(/^https?:\/\/(www\.)?/i, '').slice(0, 22),
          }
        : null,
    },
    summary: personal.summary || null,
    metrics: [],
    sections: [],
  }

  return (
    <EditorialBuilderSheet
      model={model}
      accentColor={accentColor}
      customBodyNodes={
        <OrderedSections
          nodes={nodes}
          renderCustomSection={renderCustomSection}
        />
      }
    />
  )
}
