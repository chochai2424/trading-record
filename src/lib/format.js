// Display formatting helpers. Storage keeps full precision; we round only here.

/** Money with the currency's symbol, 2 dp. Returns an em dash for null/undefined. */
export function money(value, currency = 'USD') {
  if (value === null || value === undefined || value === '') return '—'
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency,
    currencyDisplay: 'narrowSymbol',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(Number(value))
}

/** Signed money for P/L, e.g. "+$12.40" / "−$3.10". */
export function signedMoney(value, currency = 'USD') {
  if (value === null || value === undefined || value === '') return '—'
  const n = Number(value)
  const sign = n > 0 ? '+' : n < 0 ? '−' : ''
  return sign + money(Math.abs(n), currency)
}

/** Shares with up to 7 dp, trailing zeros trimmed. */
export function shares(value) {
  return Number(value).toLocaleString('en-US', { maximumFractionDigits: 7 })
}

/** Executed price with 2–4 dp. */
export function price(value) {
  return Number(value).toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 4,
  })
}

/** ISO date -> "15 Mar 2026". */
export function shortDate(iso) {
  if (!iso) return '—'
  const d = new Date(iso + 'T00:00:00')
  return d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })
}
