import { summary, monthlyPL, perTicker } from '../lib/calc'
import { money, signedMoney } from '../lib/format'
import { MonthlyPLChart, EquityCurveChart } from './Charts'

/** One KPI stat tile. `tone` colors the value (profit/loss/neutral). */
function KpiTile({ label, value, tone = 'neutral' }) {
  const color = tone === 'profit' ? 'text-profit' : tone === 'loss' ? 'text-loss' : 'text-text'
  return (
    <div className="glass px-4 py-4">
      <div className="mb-1.5 text-xs font-medium uppercase tracking-wide text-muted">{label}</div>
      <div className={`tabular text-2xl font-bold ${color}`}>{value}</div>
    </div>
  )
}

/** Build [{month, pl}] sorted, plus the running cumulative [{month, cum}]. */
function seriesFor(monthMap) {
  const months = Object.keys(monthMap).sort()
  let run = 0
  const bars = months.map((m) => ({ month: m, pl: monthMap[m] }))
  const cum = months.map((m) => {
    run = Math.round((run + monthMap[m]) * 100) / 100
    return { month: m, cum: run }
  })
  return { bars, cum }
}

/**
 * Presentational dashboard for the selected `currency` lens: KPIs + monthly P/L
 * bar + equity curve, and a per-ticker table. Pure — takes trade rows (already
 * through assignRoundPL) and derives everything.
 */
export default function DashboardView({ trades, currency }) {
  const s = summary(trades)
  const monthly = monthlyPL(trades)
  const tickers = perTicker(trades).filter((r) => r.currency === currency)
  const k = s[currency]

  if (trades.length === 0) {
    return (
      <div className="glass py-20 text-center text-muted">
        Add or upload trades to see your monthly P/L here.
      </div>
    )
  }

  if (!k) {
    const have = Object.keys(s).sort().join(', ')
    return (
      <div className="glass py-20 text-center text-muted">
        No {currency} trades yet.{have && <> Switch the currency lens to view {have}.</>}
      </div>
    )
  }

  const { bars, cum } = seriesFor(monthly[currency] ?? {})

  return (
    <section className="rise space-y-6">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <KpiTile label="Realized P/L" value={signedMoney(k.realizedPL, currency)} tone={k.realizedPL >= 0 ? 'profit' : 'loss'} />
        <KpiTile label="Win rate" value={`${Math.round(k.winRate * 100)}%`} />
        <KpiTile label="Closed rounds" value={String(k.closedRounds)} />
        <KpiTile label="Total fees" value={money(k.fees, currency)} />
      </div>

      <div className="grid gap-4 xl:grid-cols-2">
        <div className="glass p-5">
          <div className="mb-3 text-sm font-semibold text-muted">Monthly realized P/L</div>
          <MonthlyPLChart data={bars} currency={currency} />
        </div>
        <div className="glass p-5">
          <div className="mb-3 text-sm font-semibold text-muted">Cumulative realized P/L</div>
          <EquityCurveChart data={cum} currency={currency} />
        </div>
      </div>

      <div className="glass overflow-x-auto">
        <div className="px-5 pb-1 pt-4 text-sm font-semibold text-muted">By ticker</div>
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-border text-left text-xs uppercase tracking-wide text-muted">
              <th className="px-5 py-3 font-semibold">Ticker</th>
              <th className="px-5 py-3 text-right font-semibold">Closed rounds</th>
              <th className="px-5 py-3 text-right font-semibold">Realized P/L</th>
              <th className="px-5 py-3 text-right font-semibold">Fees</th>
            </tr>
          </thead>
          <tbody>
            {tickers.map((r) => (
              <tr key={`${r.ticker}-${r.currency}`} className="border-b border-border/60 last:border-0">
                <td className="px-5 py-3 font-semibold">{r.ticker}</td>
                <td className="tabular px-5 py-3 text-right">{r.rounds}</td>
                <td className={`tabular px-5 py-3 text-right font-semibold ${r.rounds === 0 ? 'text-muted' : r.realizedPL >= 0 ? 'text-profit' : 'text-loss'}`}>
                  {r.rounds === 0 ? '—' : signedMoney(r.realizedPL, r.currency)}
                </td>
                <td className="tabular px-5 py-3 text-right text-muted">{money(r.fees, r.currency)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  )
}
