import { useState } from 'react'
import { suggestTotalCost, round2 } from '../lib/calc'
import { money } from '../lib/format'

const BLANK = {
  date: '',
  order: 'Buy',
  ticker: '',
  currency: 'USD',
  share: '',
  price: '',
  fee: '',
  total_cost: '',
}

/**
 * Add/edit a trade in a modal. total_cost auto-fills from share*price±fee as you
 * type, but stays editable (the broker's stated Total Credit / Stock Amount is
 * authoritative — see calc.js). Pass `initial` to edit, or null to add. Also
 * used as the slip-confirm card via `title` and `notice` (a banner of OCR
 * warnings shown above the fields).
 */
export default function TradeForm({ initial, onSave, onClose, title, notice }) {
  const [f, setF] = useState(() =>
    initial
      ? { ...initial, share: String(initial.share), price: String(initial.price),
          fee: String(initial.fee), total_cost: String(initial.total_cost) }
      : BLANK,
  )
  const [totalTouched, setTotalTouched] = useState(Boolean(initial))
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(null)

  const suggestion =
    f.share && f.price ? suggestTotalCost(f.order, f.share, f.price, f.fee) : null

  function set(key, value) {
    setF((prev) => {
      const next = { ...prev, [key]: value }
      // Keep total_cost synced to the suggestion until the user edits it directly.
      if (!totalTouched && ['order', 'share', 'price', 'fee'].includes(key)) {
        const s = next.share && next.price
          ? suggestTotalCost(next.order, next.share, next.price, next.fee)
          : ''
        next.total_cost = s === '' ? '' : String(s)
      }
      return next
    })
  }

  async function handleSubmit(e) {
    e.preventDefault()
    setError(null)
    const row = {
      date: f.date,
      order: f.order,
      ticker: f.ticker.trim().toUpperCase(),
      currency: f.currency,
      share: Number(f.share),
      price: Number(f.price),
      fee: round2(Number(f.fee) || 0),
      total_cost: round2(Number(f.total_cost)),
      // pl is intentionally omitted — it's derived per round at read time.
    }
    if (!row.date || !row.ticker || !(row.share > 0) || row.price < 0 || !(row.total_cost > 0)) {
      setError('Fill date, ticker, a positive share count, a price, and a total cost.')
      return
    }
    setBusy(true)
    try {
      await onSave(row)
    } catch (err) {
      setError(err.message ?? 'Could not save.')
      setBusy(false)
    }
  }

  const field = 'w-full rounded-lg border border-border bg-bg px-3 py-2 text-text outline-none focus:border-accent focus:ring-2 focus:ring-accent/40'
  const label = 'mb-1 block text-xs text-muted'

  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-black/60 p-4" onClick={onClose}>
      <div
        className="w-full max-w-lg rounded-xl border border-border bg-surface p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <h3 className="mb-4 text-lg font-semibold">{title ?? (initial ? 'Edit trade' : 'Add trade')}</h3>
        {notice}
        <form onSubmit={handleSubmit} className="grid grid-cols-2 gap-4">
          <div>
            <label className={label} htmlFor="date">Date</label>
            <input id="date" type="date" required value={f.date}
              onChange={(e) => set('date', e.target.value)} className={field} />
          </div>
          <div>
            <label className={label} htmlFor="order">Order</label>
            <select id="order" value={f.order} onChange={(e) => set('order', e.target.value)} className={`${field} cursor-pointer`}>
              <option value="Buy">Buy</option>
              <option value="Sell">Sell</option>
            </select>
          </div>
          <div>
            <label className={label} htmlFor="ticker">Ticker</label>
            <input id="ticker" type="text" required placeholder="ACME" value={f.ticker}
              onChange={(e) => set('ticker', e.target.value)} className={`${field} uppercase`} />
          </div>
          <div>
            <label className={label} htmlFor="currency">Currency</label>
            <select id="currency" value={f.currency} onChange={(e) => set('currency', e.target.value)} className={`${field} cursor-pointer`}>
              <option value="USD">USD</option>
              <option value="THB">THB</option>
            </select>
          </div>
          <div>
            <label className={label} htmlFor="share">Shares</label>
            <input id="share" type="number" step="any" min="0" required placeholder="4.8750000" value={f.share}
              onChange={(e) => set('share', e.target.value)} className={`${field} tabular`} />
          </div>
          <div>
            <label className={label} htmlFor="price">Executed price</label>
            <input id="price" type="number" step="any" min="0" required placeholder="20.50" value={f.price}
              onChange={(e) => set('price', e.target.value)} className={`${field} tabular`} />
          </div>
          <div>
            <label className={label} htmlFor="fee">Fee</label>
            <input id="fee" type="number" step="any" min="0" placeholder="0.08" value={f.fee}
              onChange={(e) => set('fee', e.target.value)} className={`${field} tabular`} />
          </div>
          <div>
            <label className={label} htmlFor="total">
              Total cost {suggestion != null && !totalTouched && <span className="text-muted">(auto)</span>}
            </label>
            <input id="total" type="number" step="any" required value={f.total_cost}
              onChange={(e) => { setTotalTouched(true); set('total_cost', e.target.value) }}
              className={`${field} tabular`} />
          </div>

          {suggestion != null && (
            <p className="col-span-2 -mt-1 text-xs text-muted">
              Suggested from shares × price {f.order === 'Sell' ? '−' : '+'} fee ={' '}
              <span className="tabular text-text">{money(suggestion, f.currency)}</span>. Edit if the
              slip's stated total differs.
            </p>
          )}
          {error && <p className="col-span-2 text-sm text-loss">{error}</p>}

          <div className="col-span-2 mt-2 flex justify-end gap-2">
            <button type="button" onClick={onClose}
              className="cursor-pointer rounded-lg border border-border px-4 py-2 text-sm text-muted hover:text-text">
              Cancel
            </button>
            <button type="submit" disabled={busy}
              className="cursor-pointer rounded-lg bg-accent px-4 py-2 text-sm font-medium text-white hover:bg-accent/90 disabled:opacity-50">
              {busy ? 'Saving…' : 'Save trade'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
