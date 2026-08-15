// Trade math. Phase 2 covers total_cost; Phase 3 adds round detection + P/L here.

/** Round to cents (2 dp). */
export function round2(n) {
  return Math.round((n + Number.EPSILON) * 100) / 100
}

/**
 * Suggested total cash for an execution:
 *   Buy  -> share*price + fee   (cash out)
 *   Sell -> share*price - fee   (cash in)
 *
 * NOTE: this is a *suggestion*. The broker's displayed executed price is
 * rounded (e.g. 49.14), so share*price only approximates the slip's stated
 * Stock Amount / Total Credit — they can differ by a few cents. The slip's
 * stated amount is the source of truth, so `total_cost` stays user-editable
 * (and Phase 4 OCR reads it straight off the slip).
 */
export function suggestTotalCost(order, share, price, fee) {
  const gross = Number(share) * Number(price)
  const f = Number(fee) || 0
  return round2(order === 'Sell' ? gross - f : gross + f)
}

/**
 * Assemble the net fee from a slip's fee lines (Phase 4).
 *   fee = net_commission_and_vat + reserved_fees(SEC + TAF)
 * net_commission_and_vat is the slip's "Commission & VAT After Discount" value
 * when present (it already nets the coupon + VAT); otherwise fall back to
 * commission + vat − coupon. All inputs taken as magnitudes (slips show −signs).
 */
export function feeFromParts(p = {}) {
  const abs = (v) => Math.abs(Number(v) || 0)
  const reserved = abs(p.sec) + abs(p.taf)
  const net =
    p.netCommissionVat === null || p.netCommissionVat === undefined
      ? abs(p.commission) + abs(p.vat) - abs(p.coupon)
      : abs(p.netCommissionVat)
  // A coupon larger than commission+VAT must not produce a negative fee.
  return round2(Math.max(0, net) + reserved)
}

// --- Round detection & realized P/L (Phase 3) ---------------------------------
// Derived at read time from the trade rows; nothing is stored back to the DB.

/** Share balance at/below which a position counts as flat (fractional dust). */
const DUST = 1e-6

/** Chronological order: by date, then insert order (created_at), then id. */
function chrono(a, b) {
  if (a.date !== b.date) return a.date < b.date ? -1 : 1
  const ca = a.created_at ?? '', cb = b.created_at ?? ''
  if (ca !== cb) return ca < cb ? -1 : 1
  return String(a.id) < String(b.id) ? -1 : 1
}

/**
 * Returns the trades unchanged in order, each with a derived `pl`:
 * a number on every round-closing Sell, null everywhere else.
 *
 * A round is per ticker+currency: buys accumulate shares until a sell brings the
 * balance back to ~0. Realized P/L = Σ(sell total_cost) − Σ(buy total_cost) in
 * that round, written on the closing sell. Partial sells (balance still > 0) and
 * still-open positions stay null. Sells with no open position are ignored (no
 * cost basis to compute against).
 */
export function assignRoundPL(trades) {
  const groups = new Map()
  for (const t of trades) {
    const key = `${t.ticker}|${t.currency}`
    if (!groups.has(key)) groups.set(key, [])
    groups.get(key).push(t)
  }

  const plById = new Map()
  for (const rows of groups.values()) {
    let balance = 0, buyCost = 0, sellCredit = 0, open = false
    for (const t of [...rows].sort(chrono)) {
      if (t.order === 'Buy') {
        balance += Number(t.share)
        buyCost += Number(t.total_cost)
        open = true
      } else if (open) {
        balance -= Number(t.share)
        sellCredit += Number(t.total_cost)
        // ponytail: overselling (balance < 0, i.e. a data-entry error or a short)
        // just closes the round here; short positions aren't modeled.
        if (balance <= DUST) {
          plById.set(t.id, round2(sellCredit - buyCost))
          balance = 0; buyCost = 0; sellCredit = 0; open = false
        }
      }
      // Sell with no open position -> ignored (can't compute a cost basis).
    }
  }

  return trades.map((t) => ({ ...t, pl: plById.has(t.id) ? plById.get(t.id) : null }))
}

/**
 * Realized P/L bucketed by currency then month ("YYYY-MM"), from the closing
 * sells. Expects rows that already went through assignRoundPL.
 * Shape: { USD: { '2026-08': 58.08 }, THB: { ... } }
 */
export function monthlyPL(trades) {
  const out = {}
  for (const t of trades) {
    if (t.pl == null) continue
    const month = String(t.date).slice(0, 7)
    out[t.currency] ??= {}
    out[t.currency][month] = round2((out[t.currency][month] ?? 0) + Number(t.pl))
  }
  return out
}

/**
 * Per-currency KPIs from rows that already went through assignRoundPL:
 * realized P/L, total fees, closed rounds, and win rate (0–1).
 */
export function summary(trades) {
  const out = {}
  for (const t of trades) {
    const c = t.currency
    out[c] ??= { realizedPL: 0, fees: 0, closedRounds: 0, wins: 0, winRate: 0 }
    out[c].fees = round2(out[c].fees + Number(t.fee || 0))
    if (t.pl != null) {
      out[c].realizedPL = round2(out[c].realizedPL + Number(t.pl))
      out[c].closedRounds += 1
      if (Number(t.pl) > 0) out[c].wins += 1
    }
  }
  for (const c of Object.keys(out)) {
    out[c].winRate = out[c].closedRounds ? out[c].wins / out[c].closedRounds : 0
  }
  return out
}

/**
 * Per ticker+currency breakdown from rows that already went through
 * assignRoundPL: closed rounds, realized P/L, and total fees. Sorted by
 * realized P/L descending. For the dashboard's per-ticker table.
 */
export function perTicker(trades) {
  const m = new Map()
  for (const t of trades) {
    const key = `${t.ticker}|${t.currency}`
    if (!m.has(key)) m.set(key, { ticker: t.ticker, currency: t.currency, rounds: 0, realizedPL: 0, fees: 0 })
    const r = m.get(key)
    r.fees = round2(r.fees + Number(t.fee || 0))
    if (t.pl != null) {
      r.rounds += 1
      r.realizedPL = round2(r.realizedPL + Number(t.pl))
    }
  }
  return [...m.values()].sort((a, b) => b.realizedPL - a.realizedPL)
}
