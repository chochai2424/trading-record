// Runnable self-check:  node src/lib/calc.test.mjs
// Asserts the total_cost math against the two sample slips.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'
import { suggestTotalCost, assignRoundPL, monthlyPL, summary, feeFromParts, perTicker } from './calc.js'
import { parseSlip, slipToTrade } from './slip.js'

const HERE = dirname(fileURLToPath(import.meta.url))

// Buy slip (ACME, 15 Mar 2026): 4.8750000 sh @ 20.50, fee 0.08 -> 100.02.
assert.equal(suggestTotalCost('Buy', 4.8750000, 20.50, 0.08), 100.02)

// Sell slip (ACME, 10 Apr 2026): 20.1234567 sh @ 25.00, fee 0.03.
// The displayed price (25.00) is rounded, so share*price-fee (503.06) lands
// ~2 cents off the slip's stated total (503.08). This is WHY total_cost is
// editable / read from the slip — assert only that it's within the rounding gap.
const sellSuggestion = suggestTotalCost('Sell', 20.1234567, 25.00, 0.03)
assert.ok(
  Math.abs(sellSuggestion - 503.08) <= 0.02,
  `sell suggestion ${sellSuggestion} should be within 2c of slip total 503.08`,
)

// --- Round detection & P/L ---------------------------------------------------

// A helper to make a row concisely. created_at orders same-day trades.
let seq = 0
const row = (o) => ({ id: String(++seq), created_at: String(seq).padStart(4, '0'), ...o })

const trades = [
  // Round A (ACME USD): two buys, one sell to zero -> P/L on the sell.
  row({ date: '2026-07-31', order: 'Buy', ticker: 'ACME', currency: 'USD', share: 3, total_cost: 107.54, fee: 0.08 }),
  row({ date: '2026-08-05', order: 'Buy', ticker: 'ACME', currency: 'USD', share: 2, total_cost: 80.05, fee: 0.05 }),
  row({ date: '2026-08-13', order: 'Sell', ticker: 'ACME', currency: 'USD', share: 5, total_cost: 245.67, fee: 0.03 }),
  // Round B (AAPL USD): two buys, a PARTIAL sell (stays open), then close.
  row({ date: '2026-08-02', order: 'Buy', ticker: 'AAPL', currency: 'USD', share: 5, total_cost: 501, fee: 1 }),
  row({ date: '2026-08-03', order: 'Buy', ticker: 'AAPL', currency: 'USD', share: 5, total_cost: 551, fee: 1 }),
  row({ date: '2026-08-06', order: 'Sell', ticker: 'AAPL', currency: 'USD', share: 4, total_cost: 479, fee: 1 }),
  row({ date: '2026-08-09', order: 'Sell', ticker: 'AAPL', currency: 'USD', share: 6, total_cost: 779, fee: 1 }),
  // Round C (PTT THB): a loss.
  row({ date: '2026-08-01', order: 'Buy', ticker: 'PTT', currency: 'THB', share: 100, total_cost: 3458.05, fee: 8.05 }),
  row({ date: '2026-08-10', order: 'Sell', ticker: 'PTT', currency: 'THB', share: 100, total_cost: 3292.0, fee: 8.0 }),
  // Open position (DELTA THB): never sold -> no P/L anywhere.
  row({ date: '2026-08-12', order: 'Buy', ticker: 'DELTA', currency: 'THB', share: 50, total_cost: 4400, fee: 12 }),
]

const withPL = assignRoundPL(trades)
const plOf = (id) => withPL.find((t) => t.id === id).pl

// Round A: 245.67 − (107.54 + 80.05) = 58.08 on the closing sell (id 3).
assert.equal(plOf('3'), 58.08)
// Round B: partial sell (id 6) stays open/null; close (id 7) = (479+779)−(501+551)=206.
assert.equal(plOf('6'), null)
assert.equal(plOf('7'), 206)
// Round C: 3292.00 − 3458.05 = −166.05 (loss) on the sell (id 9).
assert.equal(plOf('9'), -166.05)
// Open DELTA buy (id 10): null.
assert.equal(plOf('10'), null)
// Buys never carry P/L.
assert.equal(plOf('1'), null)

// Monthly P/L by currency: USD all closes in August (58.08 + 206 = 264.08); THB −166.05.
const monthly = monthlyPL(withPL)
assert.equal(monthly.USD['2026-08'], 264.08)
assert.equal(monthly.THB['2026-08'], -166.05)

// Summary KPIs.
const s = summary(withPL)
assert.equal(s.USD.realizedPL, 264.08)
assert.equal(s.USD.closedRounds, 2)
assert.equal(s.USD.winRate, 1) // both USD rounds profitable
assert.equal(s.THB.closedRounds, 1)
assert.equal(s.THB.winRate, 0) // the one THB round was a loss
assert.equal(s.THB.fees, 28.05) // 8.05 + 8.00 + 12.00

// Per-ticker: ACME closed 1 round +58.08, fees 0.08+0.05+0.03=0.16.
const byTicker = perTicker(withPL)
const acme = byTicker.find((r) => r.ticker === 'ACME')
assert.equal(acme.rounds, 1)
assert.equal(acme.realizedPL, 58.08)
assert.equal(acme.fees, 0.16)
const delta = byTicker.find((r) => r.ticker === 'DELTA')
assert.equal(delta.rounds, 0) // open position -> no closed rounds
assert.equal(delta.realizedPL, 0)

// --- Fee assembly ------------------------------------------------------------
// Buy: net "Commission & VAT After Discount" 0.08, no reserved -> 0.08.
assert.equal(feeFromParts({ netCommissionVat: 0.08 }), 0.08)
// Sell: "No Commission" (0) + reserved SEC 0.02 + TAF 0.01 -> 0.03.
assert.equal(feeFromParts({ netCommissionVat: 0, sec: -0.02, taf: -0.01 }), 0.03)
// Fallback when no net line: commission + vat − coupon.
assert.equal(feeFromParts({ commission: 0.15, vat: 0.0052, coupon: -0.08 }), 0.08)
// A coupon bigger than commission+VAT must not go negative.
assert.equal(feeFromParts({ commission: 0.1, vat: 0, coupon: -0.5 }), 0)

// --- Slip parsing (against the OCR output of both sample slips) ----------
const buyText = readFileSync(join(HERE, '__fixtures__', 'buyslip.ocr.txt'), 'utf8')
const sellText = readFileSync(join(HERE, '__fixtures__', 'sellslip.ocr.txt'), 'utf8')

const buy = parseSlip(buyText)
assert.equal(buy.order, 'Buy')
assert.equal(buy.ticker, 'ACME')
assert.equal(buy.currency, 'USD')
assert.equal(buy.price, 20.50)
assert.equal(buy.share, 4.875)
assert.equal(buy.date, '2026-03-15')
assert.equal(feeFromParts(buy.feeParts), 0.08)

const sell = parseSlip(sellText)
assert.equal(sell.order, 'Sell')
assert.equal(sell.ticker, 'ACME')
assert.equal(sell.price, 25.00)
assert.equal(sell.share, 20.1234567)
assert.equal(sell.date, '2026-04-10')
assert.equal(feeFromParts(sell.feeParts), 0.03)

// End-to-end: slip text -> draft trade row. total_cost uses the slip's stated
// Stock Amount, so it matches the slip exactly (not the rounded share*price).
const buyTrade = slipToTrade(buyText)
assert.equal(buyTrade.row.total_cost, 100.02) // 99.94 + 0.08 (stated Stock Amount)
assert.equal(buyTrade.warnings.length, 0) // clean parse, nothing to flag
assert.equal(buyTrade.row.order, 'Buy') // no hint -> order from OCR text
const sellTrade = slipToTrade(sellText)
assert.equal(sellTrade.row.fee, 0.03)
assert.equal(sellTrade.row.total_cost, 503.08) // 503.11 − 0.03

// Colour hint is authoritative: it overrides the OCR'd word and flips the
// total_cost sign (Sell subtracts the fee from the stated Stock Amount).
const flipped = slipToTrade(buyText, 'Sell')
assert.equal(flipped.row.order, 'Sell')
assert.equal(flipped.row.total_cost, 99.86) // 99.94 − 0.08
assert.equal(flipped.warnings.length, 0)

console.log('calc self-check passed:', {
  totalCost: { buy: suggestTotalCost('Buy', 4.8750000, 20.50, 0.08), sell: sellSuggestion },
  roundPL: { A: plOf('3'), B: plOf('7'), C: plOf('9') },
  monthly,
  parsedBuy: { order: buy.order, ticker: buy.ticker, share: buy.share, price: buy.price, fee: feeFromParts(buy.feeParts), total: buyTrade.row.total_cost },
  parsedSell: { order: sell.order, ticker: sell.ticker, share: sell.share, price: sell.price, fee: feeFromParts(sell.feeParts) },
})
