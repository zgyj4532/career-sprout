import './WorkspaceHeading.css'

function CompassTrail() {
  return (
    <>
      <path d="M12 65c0-14 17-20 30-31 13-11 23-21 40-19 18 2 25 9 43 10 17 1 28 11 26 26-3 22-30 35-66 35-38 0-73 1-73-21Z" fill="currentColor" fillOpacity=".09" stroke="none" />
      <path d="M24 72c15 6 33 6 38-4 4-9-11-10-10-19 1-8 17-10 29-5" strokeDasharray="2.5 4" />
      <circle cx="24" cy="72" r="4" fill="var(--card)" />
      <circle cx="106" cy="52" r="27" fill="currentColor" fillOpacity=".14" stroke="none" />
      <circle cx="103" cy="49" r="27" fill="var(--card)" />
      <circle cx="103" cy="49" r="21.5" opacity=".4" />
      <path d="M103 30v3.5m0 31v3.5M84 49h3.5m31 0h3.5" opacity=".55" />
      <polygon points="113 39 106.5 52.5 93 59 99.5 45.5 113 39" fill="currentColor" fillOpacity=".24" />
      <circle cx="103" cy="49" r="2.2" fill="currentColor" stroke="none" />
      <path className="campus-workspace-heading-accent" d="M45 35c.3-4.4 3.6-6.8 8-6.1.3 4.2-2.6 7.5-8 6.1Z" fill="currentColor" fillOpacity=".2" />
    </>
  )
}

function StitchedResume() {
  return (
    <>
      <path d="M14 65c0-16 16-26 34-33 15-6 16-13 34-15 21-2 34 14 51 21 13 5 19 13 15 25-6 17-37 26-70 26-29 0-64-6-64-24Z" fill="currentColor" fillOpacity=".09" stroke="none" />
      <rect x="78" y="23" width="42" height="60" rx="5" transform="rotate(10 99 53)" fill="var(--subtle)" />
      <g transform="rotate(-6 72 50)">
        <path d="M42 17a4.5 4.5 0 0 1 4.5-4.5h42L103 27v51.5a4.5 4.5 0 0 1-4.5 4.5h-52A4.5 4.5 0 0 1 42 78.5Z" fill="var(--card)" />
        <path d="M88.5 12.5V23a4 4 0 0 0 4 4H103" opacity=".55" />
        <rect x="52" y="25" width="12" height="12" rx="3" fill="currentColor" fillOpacity=".18" stroke="none" />
        <path d="M70 29h12m-12 6h17M52 46h39m-39 7h31m-31 9h36m-36 7h22" opacity=".58" />
        <path d="m83 72 3 3 6.5-7" strokeWidth="1.9" />
      </g>
      <path className="campus-workspace-heading-accent" d="M119 20c.3-4.2 3.5-6.5 7.6-5.8.3 4-2.4 7.1-7.6 5.8Z" fill="currentColor" fillOpacity=".22" />
    </>
  )
}

function InterviewMicrophone() {
  return (
    <>
      <path d="M13 58c1-14 18-27 36-28 14-2 23 1 37-4 22-8 39-6 54 8 12 12 10 33-7 43-16 9-39 12-63 11-27-1-59-9-57-30Z" fill="currentColor" fillOpacity=".09" stroke="none" />
      <path d="M23 53h6l3.5-5 4.5 11 4.5-15 3.8 9h7.5m55 0h7l3.5-6 4.5 12 3.8-8 3.5 2h6.5" opacity=".42" />
      <rect x="70" y="19" width="24" height="44" rx="12" fill="var(--card)" />
      <path d="M70 46h24v5a12 12 0 0 1-24 0Z" fill="currentColor" fillOpacity=".18" stroke="none" />
      <path d="M65 46v7a17 17 0 0 0 34 0v-7" strokeWidth="1.85" />
      <path d="M82 70v12m-14 0h28" strokeWidth="1.85" />
      <path d="M77 30h10m-12 5.5h14m-14 5.5h14" opacity=".6" />
      <path className="campus-workspace-heading-accent" d="M104 26c2.5 2 4 5 4 8.5m3.5-12.5c4 3 6.5 7.8 6.5 12.5" />
    </>
  )
}

const illustrations = { jobs: CompassTrail, resume: StitchedResume, interview: InterviewMicrophone }

export default function WorkspaceHeading({ kind, title, description }) {
  const Illustration = illustrations[kind]
  return (
    <header className="campus-workspace-heading">
      <div>
        <h1>{title}</h1>
        <p>{description}</p>
      </div>
      <svg className="campus-workspace-heading-art" viewBox="0 0 160 100" width="160" height="100" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
        <Illustration />
      </svg>
    </header>
  )
}
