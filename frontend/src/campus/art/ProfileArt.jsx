const motifs = {
  personal: <><rect x="5" y="3.5" width="14" height="17" rx="2.5" fill="currentColor" fillOpacity="0.12" /><path d="M8.8 3.5v17M3.5 8h2.5m-2.5 4h2.5m-2.5 4h2.5m5.8-7.5h4.2m-4.2 4h3.2" /></>,
  experiences: <><path d="M4.5 18.5h5a2.8 2.8 0 0 0 0-5.6H8.2a2.8 2.8 0 0 1 0-5.6h5.8" /><path d="M16 12V3.5l4.8 2.4L16 8.3Z" fill="currentColor" fillOpacity="0.2" /><path d="M16 12V3.5" /><circle cx="4.5" cy="18.5" r="1.6" fill="currentColor" stroke="none" /></>,
  skills: <><rect x="3" y="7.5" width="18" height="12.5" rx="2.5" fill="currentColor" fillOpacity="0.12" /><path d="M8.5 7.5V5.8a1.8 1.8 0 0 1 1.8-1.8h3.4a1.8 1.8 0 0 1 1.8 1.8v1.7M3 12.8h7m4 0h7m-11-1.2h4v2.6h-4z" /></>,
  materials: <><path d="M7 13V3.5h7l3.2 3.2V13" fill="currentColor" fillOpacity="0.1" /><path d="M14 3.5v3.2h3.2M9.5 9.5h5M5.2 11.5 3 15.2V19a1.5 1.5 0 0 0 1.5 1.5h15A1.5 1.5 0 0 0 21 19v-3.8l-2.2-3.7M3 15.2h6l1.1 1.8h3.8l1.1-1.8h6" /></>,
}

export function ProfileMotif({ view }) {
  return (
    <svg className="profile-nav-motif" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
      {motifs[view]}
    </svg>
  )
}

function Notebook() {
  return <>
    <path d="M20 68C16 52 30 28 50 21c20-7 36-1 55-2 24-1 40 12 36 30-4 22-29 33-59 36-30 3-56-1-62-17Z" fill="currentColor" fillOpacity=".09" stroke="none" />
    <g transform="rotate(-6 74 50)">
      <rect x="41" y="19" width="62" height="66" rx="7" fill="currentColor" fillOpacity=".15" stroke="none" />
      <rect x="37" y="15" width="62" height="66" rx="7" fill="var(--card)" />
      <path d="M49 15v66" opacity=".45" />
      <path d="M34 28h7m-7 14h7m-7 14h7m-7 14h7" strokeWidth="2" />
      <rect x="56" y="25" width="34" height="30" rx="4" fill="currentColor" fillOpacity=".1" stroke="none" />
      <path d="M73 50v-9" />
      <path d="M73 42c.4-5 4.2-7.8 9.2-7 .4 4.8-3 8.6-9.2 7Z" fill="currentColor" fillOpacity=".24" />
      <path d="M73 45c-.5-3.6-3.8-5.6-7.8-5-.3 3.8 2.3 6.6 7.8 5Z" fill="currentColor" fillOpacity=".15" />
      <path d="M57 63h30m-30 6h20" opacity=".48" />
      <path d="M91 15v13l-3.5-2.5L84 28V15" fill="currentColor" fillOpacity=".22" />
    </g>
    <path d="m112 73 15-33a3.5 3.5 0 0 1 6.4 2.9l-15 33-8.4 6.5Z" fill="var(--card)" />
    <path d="m112 73 6.4 2.9m6.8-31.8 6.4 2.9" opacity=".65" />
  </>
}

function MilestoneTrail() {
  return <>
    <path d="M16 65c3-14 22-17 35-28 17-15 26-21 47-18 22 3 43 12 46 30 4 23-20 35-53 37-28 2-80 8-75-21Z" fill="currentColor" fillOpacity=".09" stroke="none" />
    <path d="M28 75c14-5 24 4 37-5 15-10 7-20 25-26 15-5 28-2 30-19" strokeWidth="2" strokeDasharray="3 4.5" />
    <circle cx="28" cy="75" r="4.5" fill="var(--card)" />
    <circle cx="65" cy="70" r="5" fill="var(--card)" />
    <circle cx="90" cy="44" r="5.5" fill="var(--card)" />
    <circle cx="90" cy="44" r="2" fill="currentColor" stroke="none" />
    <path d="M120 33V13" strokeWidth="1.8" />
    <path d="M120 14c7-3 11 4 18 0l-3.5 8.5c-5.5 2-8-4-14.5-1.5Z" fill="currentColor" fillOpacity=".22" />
    <path d="M44 43c.3-4.2 3.4-6.4 7.4-5.8.3 4-2.3 7.2-7.4 5.8Z" fill="currentColor" fillOpacity=".16" />
  </>
}

function Toolkit() {
  return <>
    <path d="M20 64c6-11 10-26 26-32 14-5 26 1 42-3 23-6 47-2 52 13 8 22-18 43-51 44-31 1-80-3-69-22Z" fill="currentColor" fillOpacity=".09" stroke="none" />
    <rect x="35" y="45" width="88" height="36" rx="7" fill="var(--card)" />
    <path d="M35 57h88v17a7 7 0 0 1-7 7H42a7 7 0 0 1-7-7Z" fill="currentColor" fillOpacity=".12" stroke="none" />
    <path d="M63 45v-7a4 4 0 0 1 4-4h24a4 4 0 0 1 4 4v7" />
    <path d="M35 57h88" opacity=".6" />
    <rect x="70" y="52" width="18" height="10" rx="3" fill="var(--card)" />
    <path d="M75 57h8" />
    <path d="M51 35c.3-4.8 4-7.4 8.8-6.7.3 4.6-2.8 8.2-8.8 6.7Z" fill="currentColor" fillOpacity=".2" />
  </>
}

function DocumentTray() {
  return <>
    <path d="M18 61c0-17 17-30 40-31 19-1 29-10 49-5 22 5 40 21 35 37-4 19-27 26-62 26-34 0-62-8-62-27Z" fill="currentColor" fillOpacity=".09" stroke="none" />
    <rect x="69" y="18" width="38" height="46" rx="4" transform="rotate(9 88 41)" fill="var(--subtle)" />
    <g transform="rotate(-6 72 42)">
      <path d="M52 18a4 4 0 0 1 4-4h24l12 12v36H52Z" fill="var(--card)" />
      <path d="M80 14v12h12m-30 7h21m-21 7h17m-17 7h20" opacity=".68" />
    </g>
    <path d="M33 62h29l5 7h24l5-7h30v13a6 6 0 0 1-6 6H39a6 6 0 0 1-6-6Z" fill="var(--card)" />
    <path d="M33 67h28l5 7h26l5-7h29v8a6 6 0 0 1-6 6H39a6 6 0 0 1-6-6Z" fill="currentColor" fillOpacity=".12" stroke="none" />
    <path d="M120 27v15m-4.5-4.5L120 42l4.5-4.5" strokeWidth="1.85" />
  </>
}

const scenes = { personal: Notebook, experiences: MilestoneTrail, skills: Toolkit, materials: DocumentTray }

export function ProfileIllustration({ view }) {
  const Scene = scenes[view]
  return (
    <svg className="profile-illustration" viewBox="0 0 160 102" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
      <Scene />
      <g className="profile-entry-dots" fill="currentColor" stroke="none">
        <circle cx="26" cy="36" r="2" />
        <circle cx="112" cy="17" r="2.5" />
        <circle cx="138" cy="56" r="1.8" />
      </g>
    </svg>
  )
}
