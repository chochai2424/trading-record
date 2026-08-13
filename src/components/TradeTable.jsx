import { money, signedMoney, shares, price, shortDate } from '../lib/format'

/**
 * Presentational ledger table. Rows are pre-sorted newest-first by the caller.
 * Money is right-aligned tabular; Buy/Sell tinted; P/L green/red with sign.
 */
export default function TradeTable({ trades, onEdit, onDelete }) {
  return (
    <div className="overflow-x-auto rounded-xl border border-border">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-border text-left text-muted">
            <th className="px-3 py-2 font-medium">Date</th>
            <th className="px-3 py-2 font-medium">Order</th>
            <th className="px-3 py-2 font-medium">Ticker</th>
            <th className="px-3 py-2 text-right font-medium">Shares</th>
            <th className="px-3 py-2 text-right font-medium">Price</th>
            <th className="px-3 py-2 text-right font-medium">Fee</th>
            <th className="px-3 py-2 text-right font-medium">Total</th>
            <th className="px-3 py-2 text-right font-medium">P/L</th>
            <th className="px-3 py-2 text-right font-medium">Actions</th>
          </tr>
        </thead>
        <tbody>
          {trades.map((t) => (
            <tr key={t.id} className="border-b border-border/50 last:border-0 hover:bg-surface/60">
              <td className="whitespace-nowrap px-3 py-2">{shortDate(t.date)}</td>
              <td className="px-3 py-2">
                <span
                  className={`rounded px-1.5 py-0.5 text-xs font-semibold ${
                    t.order === 'Buy' ? 'bg-profit/15 text-profit' : 'bg-loss/15 text-loss'
                  }`}
                >
                  {t.order}
                </span>
              </td>
              <td className="px-3 py-2 font-medium">{t.ticker}</td>
              <td className="tabular px-3 py-2 text-right">{shares(t.share)}</td>
              <td className="tabular px-3 py-2 text-right">{price(t.price)}</td>
              <td className="tabular px-3 py-2 text-right text-muted">{money(t.fee, t.currency)}</td>
              <td className="tabular px-3 py-2 text-right">{money(t.total_cost, t.currency)}</td>
              <td
                className={`tabular px-3 py-2 text-right font-medium ${
                  t.pl == null ? 'text-muted' : t.pl >= 0 ? 'text-profit' : 'text-loss'
                }`}
              >
                {t.pl == null ? '—' : signedMoney(t.pl, t.currency)}
              </td>
              <td className="whitespace-nowrap px-3 py-2 text-right">
                <button
                  type="button"
                  onClick={() => onEdit(t)}
                  className="cursor-pointer rounded px-2 py-1 text-xs text-muted hover:bg-surface hover:text-text"
                >
                  Edit
                </button>
                <button
                  type="button"
                  onClick={() => onDelete(t)}
                  className="cursor-pointer rounded px-2 py-1 text-xs text-muted hover:bg-loss/15 hover:text-loss"
                >
                  Delete
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
