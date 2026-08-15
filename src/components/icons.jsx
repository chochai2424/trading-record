// Minimal inline SVG icons (Lucide-style, 1.75 stroke). No icon dependency —
// we use a handful, so a few <path>s beat pulling in a library.
const base = {
  width: 18,
  height: 18,
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.75,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
}

export const IconDashboard = (p) => (
  <svg {...base} {...p}><rect x="3" y="3" width="7" height="9" rx="1.5" /><rect x="14" y="3" width="7" height="5" rx="1.5" /><rect x="14" y="12" width="7" height="9" rx="1.5" /><rect x="3" y="16" width="7" height="5" rx="1.5" /></svg>
)
export const IconLedger = (p) => (
  <svg {...base} {...p}><line x1="8" y1="6" x2="21" y2="6" /><line x1="8" y1="12" x2="21" y2="12" /><line x1="8" y1="18" x2="21" y2="18" /><circle cx="3.5" cy="6" r="1" /><circle cx="3.5" cy="12" r="1" /><circle cx="3.5" cy="18" r="1" /></svg>
)
export const IconUpload = (p) => (
  <svg {...base} {...p}><path d="M4 17v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2" /><path d="M12 15V3" /><path d="m7 8 5-5 5 5" /></svg>
)
export const IconExport = (p) => (
  <svg {...base} {...p}><path d="M12 3v12" /><path d="m7 10 5 5 5-5" /><path d="M5 21h14" /></svg>
)
export const IconArrowUpRight = (p) => (
  <svg {...base} {...p}><path d="M7 17 17 7" /><path d="M8 7h9v9" /></svg>
)
export const IconArrowDownRight = (p) => (
  <svg {...base} {...p}><path d="M7 7 17 17" /><path d="M17 8v9H8" /></svg>
)
export const IconMenu = (p) => (
  <svg {...base} {...p}><line x1="4" y1="6" x2="20" y2="6" /><line x1="4" y1="12" x2="20" y2="12" /><line x1="4" y1="18" x2="20" y2="18" /></svg>
)
export const IconSearch = (p) => (
  <svg {...base} {...p}><circle cx="11" cy="11" r="7" /><path d="m21 21-4.3-4.3" /></svg>
)
export const IconLogout = (p) => (
  <svg {...base} {...p}><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" /><path d="m16 17 5-5-5-5" /><path d="M21 12H9" /></svg>
)
export const IconPlus = (p) => (
  <svg {...base} {...p}><path d="M12 5v14" /><path d="M5 12h14" /></svg>
)

/** Dime brand mark: mint gradient disc with a subtle facet. */
export function Logo({ size = 34 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 40 40" aria-hidden="true">
      <defs>
        <radialGradient id="dime-disc" cx="35%" cy="30%" r="80%">
          <stop offset="0%" stopColor="#8CFFB6" />
          <stop offset="55%" stopColor="#5EF490" />
          <stop offset="100%" stopColor="#37D879" />
        </radialGradient>
      </defs>
      <circle cx="20" cy="20" r="18" fill="url(#dime-disc)" />
      <path d="M20 8a12 12 0 0 1 0 24 8 8 0 0 0 0-24Z" fill="#0A0C0A" opacity="0.18" />
      <circle cx="20" cy="20" r="4.6" fill="#0A0C0A" opacity="0.22" />
    </svg>
  )
}
