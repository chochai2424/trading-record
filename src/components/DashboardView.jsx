import { summary, monthlyPL, perTicker } from '../lib/calc'
import { money, signedMoney } from '../lib/format'
import { MonthlyPLChart, EquityCurveChart } from './Charts'

/** One KPI stat tile. `tone` colors the value (profit/loss/neutral). */
function KpiTile({ label, value, tone = 'neutral' }) {
  const color = tone === 'profit' ? 'text-profit' : tone === 'loss' ? 'text-loss' : 'text-text'
  return (
    <div className="rounded-xl border border-border bg-surface px-4 py-3">
      <div className="mb-1 text-xs text-muted">{label}</div>
      <div className={`tabular text-xl font-semibold ${color}`}>{value}</div>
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
 * Presentational dashboard: per-currency KPIs + monthly P/L bar + equity curve,
 * and a per-ticker table. Pure — takes trade rows (already through
 * assignRoundPL) and derives everything.
 */
export default function DashboardView({ trades }) {
  const s = summary(trades)
  const monthly = monthlyPL(trades)
  const tickers = perTicker(trades)
  const currencies = Object.keys(s).sort()

  if (trades.length === 0) {
    return (
      <section>
        <h2 className="mb-1 text-2xl font-semibold">Dashboard</h2>
        <div className="mt-6 rounded-xl border border-dashed border-border py-20 text-center text-muted">
          Add or upload trades to see your monthly P/L here.
        </div>
      </section>
    )
  }

  return (
    <section className="space-y-10">
      <h2 className="text-2xl font-semibold">Dashboard</h2>

      {currencies.map((cur) => {
        const k = s[cur]
        const { bars, cum } = seriesFor(monthly[cur] ?? {})
        return (
          <div key={cur} className="space-y-4">
            <h3 className="flex items-center gap-2 text-lg font-semibold">
              <span>{cur}</span>
              <span className="text-sm font-normal text-muted">realized</span>
            </h3>

            <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
              <KpiTile label="Realized P/L" value={signedMoney(k.realizedPL, cur)} tone={k.realizedPL >= 0 ? 'profit' : 'loss'} />
              <KpiTile label="Win rate" value={`${Math.round(k.winRate * 100)}%`} />
              <KpiTile label="Closed rounds" value={String(k.closedRounds)} />
              <KpiTile label="Total fees" value={money(k.fees, cur)} />
            </div>

            <div className="grid gap-4 lg:grid-cols-2">
              <div className="rounded-xl border border-border bg-surface p-4">
                <div className="mb-2 text-sm text-muted">Monthly realized P/L</div>
                <MonthlyPLChart data={bars} currency={cur} />
              </div>
              <div className="rounded-xl border border-border bg-surface p-4">
                <div className="mb-2 text-sm text-muted">Cumulative realized P/L</div>
                <EquityCurveChart data={cum} currency={cur} />
              </div>
            </div>
          </div>
        )
      })}

      <div>
        <h3 className="mb-3 text-lg font-semibold">By ticker</h3>
        <div className="overflow-x-auto rounded-xl border border-border">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border text-left text-muted">
                <th className="px-3 py-2 font-medium">Ticker</th>
                <th className="px-3 py-2 font-medium">Currency</th>
                <th className="px-3 py-2 text-right font-medium">Closed rounds</th>
                <th className="px-3 py-2 text-right font-medium">Realized P/L</th>
                <th className="px-3 py-2 text-right font-medium">Fees</th>
              </tr>
            </thead>
            <tbody>
              {tickers.map((r) => (
                <tr key={`${r.ticker}-${r.currency}`} className="border-b border-border/50 last:border-0">
                  <td className="px-3 py-2 font-medium">{r.ticker}</td>
                  <td className="px-3 py-2 text-muted">{r.currency}</td>
                  <td className="tabular px-3 py-2 text-right">{r.rounds}</td>
                  <td className={`tabular px-3 py-2 text-right font-medium ${r.rounds === 0 ? 'text-muted' : r.realizedPL >= 0 ? 'text-profit' : 'text-loss'}`}>
                    {r.rounds === 0 ? '—' : signedMoney(r.realizedPL, r.currency)}
                  </td>
                  <td className="tabular px-3 py-2 text-right text-muted">{money(r.fees, r.currency)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  )
}
