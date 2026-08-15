import { money, signedMoney, shares, price, shortDate } from '../lib/format'
import { IconArrowUpRight, IconArrowDownRight } from './icons'

/** Buy/Sell pill — arrow + label so meaning never rests on colour alone (a11y). */
function OrderPill({ order }) {
  const buy = order === 'Buy'
  const Icon = buy ? IconArrowUpRight : IconArrowDownRight
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-semibold ${
        buy ? 'bg-dime-soft text-dime' : 'bg-loss/15 text-loss'
      }`}
    >
      <Icon width={12} height={12} />
      {order}
    </span>
  )
}

/**
 * Presentational ledger table. Rows are pre-sorted newest-first by the caller.
 * Money is right-aligned tabular; Buy/Sell tinted; P/L green/red with sign.
 */
export default function TradeTable({ trades, onEdit, onDelete }) {
  return (
    <div className="glass overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-border text-left text-xs uppercase tracking-wide text-muted">
            <th className="px-4 py-3 font-semibold">Date</th>
            <th className="px-4 py-3 font-semibold">Order</th>
            <th className="px-4 py-3 font-semibold">Ticker</th>
            <th className="px-4 py-3 text-right font-semibold">Shares</th>
            <th className="px-4 py-3 text-right font-semibold">Price</th>
            <th className="px-4 py-3 text-right font-semibold">Fee</th>
            <th className="px-4 py-3 text-right font-semibold">Total</th>
            <th className="px-4 py-3 text-right font-semibold">P/L</th>
            <th className="px-4 py-3 text-right font-semibold">Actions</th>
          </tr>
        </thead>
        <tbody>
          {trades.map((t) => (
            <tr key={t.id} className="border-b border-border/60 transition-colors last:border-0 hover:bg-white/[0.03]">
              <td className="whitespace-nowrap px-4 py-3 text-muted">{shortDate(t.date)}</td>
              <td className="px-4 py-3"><OrderPill order={t.order} /></td>
              <td className="px-4 py-3 font-semibold">{t.ticker}</td>
              <td className="tabular px-4 py-3 text-right">{shares(t.share)}</td>
              <td className="tabular px-4 py-3 text-right">{price(t.price)}</td>
              <td className="tabular px-4 py-3 text-right text-muted">{money(t.fee, t.currency)}</td>
              <td className="tabular px-4 py-3 text-right">{money(t.total_cost, t.currency)}</td>
              <td
                className={`tabular px-4 py-3 text-right font-semibold ${
                  t.pl == null ? 'text-muted' : t.pl >= 0 ? 'text-profit' : 'text-loss'
                }`}
              >
                {t.pl == null ? '—' : signedMoney(t.pl, t.currency)}
              </td>
              <td className="whitespace-nowrap px-4 py-3 text-right">
                <button
                  type="button"
                  onClick={() => onEdit(t)}
                  className="cursor-pointer rounded-lg px-2 py-1 text-xs text-muted transition-colors hover:bg-white/5 hover:text-text"
                >
                  Edit
                </button>
                <button
                  type="button"
                  onClick={() => onDelete(t)}
                  className="cursor-pointer rounded-lg px-2 py-1 text-xs text-muted transition-colors hover:bg-loss/15 hover:text-loss"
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
