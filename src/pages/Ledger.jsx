import { useEffect, useMemo, useState } from 'react'
import { useOutletContext } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { listTrades, addTrade, updateTrade, deleteTrade } from '../lib/trades'
import { assignRoundPL } from '../lib/calc'
import { exportXlsx, exportCsv } from '../lib/export'
import TradeTable from '../components/TradeTable'
import TradeForm from '../components/TradeForm'
import SlipUpload from '../components/SlipUpload'
import { IconUpload, IconExport, IconPlus, IconSearch } from '../components/icons'

/**
 * Ledger view (container): loads the user's trades and handles add / edit /
 * delete, plus an All/Buy/Sell + ticker-search filter over the table. The
 * table and form are presentational; all data access is in lib/trades.js.
 * The top-bar "Upload slip" CTA reaches us via the shell's uploadNonce.
 */
export default function Ledger() {
  const { user } = useAuth()
  const { uploadNonce } = useOutletContext()
  const [trades, setTrades] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [formOpen, setFormOpen] = useState(false)
  const [slipOpen, setSlipOpen] = useState(false)
  const [editing, setEditing] = useState(null)
  const [side, setSide] = useState('All') // All | Buy | Sell
  const [query, setQuery] = useState('')

  async function refresh() {
    setLoading(true)
    setError(null)
    try {
      // P/L is derived from the rows at read time, never stored (avoids stale
      // values when trades are edited or deleted).
      setTrades(assignRoundPL(await listTrades()))
    } catch (err) {
      setError(err.message ?? 'Could not load trades.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { refresh() }, [])

  // Open the slip modal when the shell's CTA bumps uploadNonce (skip initial 0).
  useEffect(() => { if (uploadNonce) setSlipOpen(true) }, [uploadNonce])

  const shown = useMemo(() => {
    const q = query.trim().toUpperCase()
    return trades.filter(
      (t) => (side === 'All' || t.order === side) && (!q || t.ticker.includes(q)),
    )
  }, [trades, side, query])

  async function handleSave(row) {
    if (editing) await updateTrade(editing.id, row)
    else await addTrade(row, user.id)
    setFormOpen(false)
    setSlipOpen(false)
    setEditing(null)
    await refresh()
  }

  async function handleDelete(t) {
    if (!window.confirm(`Delete this ${t.order} ${t.ticker} trade?`)) return
    try {
      await deleteTrade(t.id)
      await refresh()
    } catch (err) {
      setError(err.message ?? 'Could not delete trade.')
    }
  }

  const seg = (label) =>
    `cursor-pointer rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
      side === label ? 'bg-dime text-bg' : 'text-muted hover:text-text'
    }`

  return (
    <section className="rise space-y-5">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="flex items-center rounded-xl border border-border bg-bg2 p-0.5">
          {['All', 'Buy', 'Sell'].map((s) => (
            <button key={s} type="button" onClick={() => setSide(s)} className={seg(s)}>{s}</button>
          ))}
        </div>

        <div className="relative min-w-[140px] flex-1 sm:max-w-xs">
          <IconSearch width={15} height={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search ticker…"
            className="w-full rounded-xl border border-border bg-bg2 py-2 pl-9 pr-3 text-sm uppercase text-text outline-none placeholder:normal-case placeholder:text-muted focus:border-dime/50"
          />
        </div>

        <div className="ml-auto flex items-center gap-2">
          {trades.length > 0 && (
            <div className="flex items-center overflow-hidden rounded-xl border border-border">
              <button
                type="button"
                onClick={() => exportXlsx(trades)}
                className="flex cursor-pointer items-center gap-1.5 px-3 py-2 text-sm text-muted transition-colors hover:bg-white/5 hover:text-text"
                title="Download Excel (.xlsx) with a monthly P/L sheet"
              >
                <IconExport width={15} height={15} /> .xlsx
              </button>
              <button
                type="button"
                onClick={() => exportCsv(trades)}
                className="cursor-pointer border-l border-border px-3 py-2 text-sm text-muted transition-colors hover:bg-white/5 hover:text-text"
                title="Download the ledger as .csv"
              >
                .csv
              </button>
            </div>
          )}
          <button
            type="button"
            onClick={() => setSlipOpen(true)}
            className="btn-ghost flex cursor-pointer items-center gap-1.5"
          >
            <IconUpload width={15} height={15} /> Upload
          </button>
          <button
            type="button"
            onClick={() => { setEditing(null); setFormOpen(true) }}
            className="btn-primary flex cursor-pointer items-center gap-1.5"
          >
            <IconPlus width={15} height={15} /> Add trade
          </button>
        </div>
      </div>

      {error && (
        <p className="rounded-xl border border-loss/40 bg-loss/10 px-3 py-2 text-sm text-loss">{error}</p>
      )}

      {loading ? (
        <div className="py-20 text-center text-muted">Loading…</div>
      ) : trades.length === 0 ? (
        <div className="glass flex flex-col items-center justify-center gap-3 py-20 text-muted">
          No trades yet.
          <button
            type="button"
            onClick={() => setSlipOpen(true)}
            className="btn-primary flex cursor-pointer items-center gap-1.5"
          >
            <IconUpload width={15} height={15} /> Upload your first slip
          </button>
        </div>
      ) : shown.length === 0 ? (
        <div className="glass py-16 text-center text-muted">No trades match this filter.</div>
      ) : (
        <TradeTable
          trades={shown}
          onEdit={(t) => { setEditing(t); setFormOpen(true) }}
          onDelete={handleDelete}
        />
      )}

      {formOpen && (
        <TradeForm
          initial={editing}
          onSave={handleSave}
          onClose={() => { setFormOpen(false); setEditing(null) }}
        />
      )}

      {slipOpen && (
        <SlipUpload onSave={handleSave} onClose={() => setSlipOpen(false)} />
      )}
    </section>
  )
}
