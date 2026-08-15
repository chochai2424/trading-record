import {
  ResponsiveContainer, BarChart, Bar, Cell, XAxis, YAxis, CartesianGrid,
  Tooltip, ReferenceLine, LabelList, AreaChart, Area,
} from 'recharts'
import { money, signedMoney } from '../lib/format'

// Dime skin colors (kept in sync with tailwind.config.js / DESIGN.md).
const PROFIT = '#5EF490' // mint
const LOSS = '#FF6B7A'
const ACCENT = '#5EF490' // equity line = mint
const GRID = 'rgba(255,255,255,0.06)'
const ZERO = 'rgba(255,255,255,0.22)'
const MUTED = '#9AA4A0'

const reduceMotion = () =>
  typeof window !== 'undefined' &&
  window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

/** "2026-08" -> "Aug 26" */
const fmtMonth = (m) => {
  const [y, mo] = String(m).split('-')
  const name = new Date(Number(y), Number(mo) - 1, 1).toLocaleDateString('en-US', { month: 'short' })
  return `${name} ${y.slice(2)}`
}

function Empty({ label }) {
  return (
    <div className="grid h-[260px] place-items-center rounded-lg border border-dashed border-border text-sm text-muted">
      {label}
    </div>
  )
}

function PLTooltip({ active, payload, currency, valueKey, label }) {
  if (!active || !payload?.length) return null
  const v = payload[0].value
  return (
    <div className="rounded-lg border border-border bg-bg2/95 px-3 py-2 text-xs shadow-glass backdrop-blur">
      <div className="mb-0.5 text-muted">{fmtMonth(payload[0].payload.month)}</div>
      <div className={`tabular font-medium ${v >= 0 ? 'text-profit' : 'text-loss'}`}>
        {label}: {valueKey === 'cum' ? money(v, currency) : signedMoney(v, currency)}
      </div>
    </div>
  )
}

/** Monthly realized P/L. Green above zero, red below, with value labels. */
export function MonthlyPLChart({ data, currency }) {
  if (!data.length) return <Empty label="No closed rounds yet." />
  return (
    <ResponsiveContainer width="100%" height={260}>
      <BarChart data={data} margin={{ top: 22, right: 8, left: 8, bottom: 0 }}>
        <CartesianGrid stroke={GRID} strokeDasharray="3 3" vertical={false} />
        <XAxis dataKey="month" tickFormatter={fmtMonth} tick={{ fill: MUTED, fontSize: 12 }} tickLine={false} axisLine={{ stroke: GRID }} />
        <YAxis tickFormatter={(v) => money(v, currency)} tick={{ fill: MUTED, fontSize: 12 }} tickLine={false} axisLine={false} width={64} />
        <ReferenceLine y={0} stroke={ZERO} />
        <Tooltip cursor={{ fill: 'rgba(255,255,255,0.04)' }} content={<PLTooltip currency={currency} valueKey="pl" label="P/L" />} />
        <Bar dataKey="pl" radius={[3, 3, 0, 0]} isAnimationActive={!reduceMotion()}>
          {data.map((d) => <Cell key={d.month} fill={d.pl >= 0 ? PROFIT : LOSS} />)}
          <LabelList dataKey="pl" position="top" formatter={(v) => signedMoney(v, currency)} style={{ fill: MUTED, fontSize: 11 }} />
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  )
}

/** Cumulative realized P/L (equity curve). */
export function EquityCurveChart({ data, currency }) {
  if (data.length < 2) return <Empty label="Not enough closed rounds yet." />
  return (
    <ResponsiveContainer width="100%" height={260}>
      <AreaChart data={data} margin={{ top: 22, right: 8, left: 8, bottom: 0 }}>
        <defs>
          <linearGradient id={`eq-${currency}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={ACCENT} stopOpacity={0.35} />
            <stop offset="100%" stopColor={ACCENT} stopOpacity={0} />
          </linearGradient>
        </defs>
        <CartesianGrid stroke={GRID} strokeDasharray="3 3" vertical={false} />
        <XAxis dataKey="month" tickFormatter={fmtMonth} tick={{ fill: MUTED, fontSize: 12 }} tickLine={false} axisLine={{ stroke: GRID }} />
        <YAxis tickFormatter={(v) => money(v, currency)} tick={{ fill: MUTED, fontSize: 12 }} tickLine={false} axisLine={false} width={64} />
        <ReferenceLine y={0} stroke={ZERO} />
        <Tooltip content={<PLTooltip currency={currency} valueKey="cum" label="Cumulative" />} />
        <Area type="monotone" dataKey="cum" stroke={ACCENT} strokeWidth={2} fill={`url(#eq-${currency})`}
          activeDot={{ r: 4, fill: ACCENT, stroke: '#0A0C0A', strokeWidth: 2 }}
          isAnimationActive={!reduceMotion()} />
      </AreaChart>
    </ResponsiveContainer>
  )
}
