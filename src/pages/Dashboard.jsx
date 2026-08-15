import { useEffect, useState } from 'react'
import { useOutletContext } from 'react-router-dom'
import { listTrades } from '../lib/trades'
import { assignRoundPL } from '../lib/calc'
import DashboardView from '../components/DashboardView'

/**
 * Dashboard view (container): loads the user's trades, derives P/L per round,
 * and hands them to the presentational DashboardView. All aggregation lives in
 * calc.js; all charting in DashboardView/Charts.
 */
export default function Dashboard() {
  const { currency } = useOutletContext()
  const [trades, setTrades] = useState(null)
  const [error, setError] = useState(null)

  useEffect(() => {
    listTrades()
      .then((rows) => setTrades(assignRoundPL(rows)))
      .catch((err) => setError(err.message ?? 'Could not load trades.'))
  }, [])

  if (error) {
    return <p className="rounded-xl border border-loss/40 bg-loss/10 px-3 py-2 text-sm text-loss">{error}</p>
  }
  if (trades === null) {
    return <div className="py-20 text-center text-muted">Loading…</div>
  }
  return <DashboardView trades={trades} currency={currency} />
}
