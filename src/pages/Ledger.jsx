import { useEffect, useState } from 'react'
import { useAuth } from '../context/AuthContext'
import { listTrades, addTrade, updateTrade, deleteTrade } from '../lib/trades'
import { assignRoundPL } from '../lib/calc'
import { exportXlsx, exportCsv } from '../lib/export'
import TradeTable from '../components/TradeTable'
import TradeForm from '../components/TradeForm'
import SlipUpload from '../components/SlipUpload'

/**
 * Ledger view (container): loads the user's trades and handles add / edit /
 * delete. The table and form are presentational; all data access is in
 * lib/trades.js.
 */
export default function Ledger() {
  const { user } = useAuth()
  const [trades, setTrades] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [formOpen, setFormOpen] = useState(false)
  const [slipOpen, setSlipOpen] = useState(false)
  const [editing, setEditing] = useState(null)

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

  return (
    <section>
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-semibold">Ledger</h2>
          <p className="text-muted">{trades.length} trade{trades.length === 1 ? '' : 's'}</p>
        </div>
        <div className="flex gap-2">
          {trades.length > 0 && (
            <div className="flex items-center overflow-hidden rounded-lg border border-border">
              <button
                type="button"
                onClick={() => exportXlsx(trades)}
                className="cursor-pointer px-3 py-2 text-sm text-muted hover:bg-surface hover:text-text"
                title="Download Excel (.xlsx) with a monthly P/L sheet"
              >
                Export .xlsx
              </button>
              <button
                type="button"
                onClick={() => exportCsv(trades)}
                className="cursor-pointer border-l border-border px-3 py-2 text-sm text-muted hover:bg-surface hover:text-text"
                title="Download the ledger as .csv"
              >
                .csv
              </button>
            </div>
          )}
          <button
            type="button"
            onClick={() => setSlipOpen(true)}
            className="cursor-pointer rounded-lg border border-accent px-4 py-2 text-sm font-medium text-accent hover:bg-accent/10"
          >
            Upload slip
          </button>
          <button
            type="button"
            onClick={() => { setEditing(null); setFormOpen(true) }}
            className="cursor-pointer rounded-lg bg-accent px-4 py-2 text-sm font-medium text-white hover:bg-accent/90"
          >
            + Add trade
          </button>
        </div>
      </div>

      {error && (
        <p className="mb-4 rounded-lg border border-loss/40 bg-loss/10 px-3 py-2 text-sm text-loss">{error}</p>
      )}

      {loading ? (
        <div className="py-20 text-center text-muted">Loading…</div>
      ) : trades.length === 0 ? (
        <div className="flex flex-col items-center justify-center gap-3 rounded-xl border border-dashed border-border py-20 text-muted">
          No trades yet.
          <button
            type="button"
            onClick={() => { setEditing(null); setFormOpen(true) }}
            className="cursor-pointer rounded-lg border border-border px-3 py-1.5 text-sm hover:border-accent hover:text-text"
          >
            Add your first trade
          </button>
        </div>
      ) : (
        <TradeTable
          trades={trades}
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
