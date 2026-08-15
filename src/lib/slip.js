import { feeFromParts, suggestTotalCost, round2 } from './calc.js'

// Pure slip-text parsing (no browser / no Tesseract) so it can be unit-tested.
// Tuned against the real buy/sell slips — see __fixtures__ and calc.test.mjs.

const MONTHS = { jan: 1, feb: 2, mar: 3, apr: 4, may: 5, jun: 6, jul: 7, aug: 8, sep: 9, oct: 10, nov: 11, dec: 12 }
const NUM = /-?\d[\d,]*(?:\.\d+)?/

const toNum = (s) => (s == null ? null : Number(String(s).replace(/,/g, '')))

/** First number appearing after the label match. */
function amountAfter(flat, labelRe) {
  const m = labelRe.exec(flat)
  if (!m) return null
  const nm = flat.slice(m.index + m[0].length).match(NUM)
  return nm ? toNum(nm[0]) : null
}

/** "31 Jul 2026" -> "2026-07-31". Prefers Submission Date, else the Status "As of" date. */
function parseDate(flat) {
  const src = /Submission Date/i.test(flat) ? flat.slice(flat.search(/Submission Date/i)) : flat
  const m = src.match(/(\d{1,2})\s+([A-Za-z]{3,})\s+(\d{4})/)
  if (!m) return null
  const mo = MONTHS[m[2].slice(0, 3).toLowerCase()]
  if (!mo) return null
  return `${m[3]}-${String(mo).padStart(2, '0')}-${String(m[1]).padStart(2, '0')}`
}

/** Net "Commission & VAT After Discount" value: 0 when the slip says "No Commission". */
function netCommissionVat(flat) {
  const i = flat.search(/Commission\s*&\s*VAT After/i)
  if (i < 0) return null
  const seg = flat.slice(i).split(/Order Type|Trading Hours|Submission Date/i)[0]
  if (/No Commission/i.test(seg)) return 0
  const nums = seg.match(/-?\d+\.\d{2}\b/g)
  return nums ? Math.abs(toNum(nums[nums.length - 1])) : null
}

/**
 * Extract raw fields from OCR'd slip text. Any field that can't be read comes
 * back null so the confirm step can flag it. Returns:
 * { order, ticker, currency, price, share, date, feeParts, statedGross, statedTotal }
 */
export function parseSlip(text) {
  const flat = String(text).replace(/\s+/g, ' ')

  // Order + ticker: "Buy IREN" / "Sell IREN". Case-sensitive ticker (ALL CAPS)
  // so prose like "your buy order" can't be mistaken for a trade.
  const om = flat.match(/\b(Buy|Sell)\s+([A-Z]{2,6})\b/)

  // Shares are the only figures with 5–7 decimals; that alone identifies them.
  const sm = flat.match(/\d+\.\d{5,8}/)

  return {
    order: om ? om[1] : null,
    ticker: om ? om[2] : null,
    currency: /\bTHB\b|฿|บาท/i.test(flat) ? 'THB' : 'USD',
    price: amountAfter(flat, /Executed Price/i),
    share: sm ? Number(sm[0]) : null,
    date: parseDate(flat),
    feeParts: {
      netCommissionVat: netCommissionVat(flat),
      commission: amountAfter(flat, /Commission Fee/i),
      vat: amountAfter(flat, /VAT\s*7?\s*%?/i),
      coupon: amountAfter(flat, /Coupon/i),
      sec: amountAfter(flat, /SEC Fee/i),
      taf: amountAfter(flat, /TAF Fee/i),
    },
    statedGross: amountAfter(flat, /Stock Amount/i),
  }
}

/**
 * Turn OCR'd slip text into a draft trade row plus any warnings for the user to
 * resolve in the confirm card. total_cost is the suggested share*price±fee (the
 * slip's stated total is authoritative, so it stays editable).
 *
 * `orderHint` is the Buy/Sell read from the slip's accent color (see color.js) —
 * green→Buy, red→Sell. It's the primary order signal because the colour is large
 * and unambiguous; the OCR'd "Buy/Sell" word is only the fallback.
 */
export function slipToTrade(text, orderHint = null) {
  const p = parseSlip(text)
  const order = orderHint ?? p.order
  const fee = feeFromParts(p.feeParts)
  const hasCore = p.share != null && p.price != null
  // total_cost: prefer the slip's stated Stock Amount (authoritative — the
  // displayed executed price is rounded), falling back to share*price ± fee.
  let total_cost = ''
  if (p.statedGross != null) {
    total_cost = round2(order === 'Sell' ? p.statedGross - fee : p.statedGross + fee)
  } else if (hasCore) {
    total_cost = suggestTotalCost(order ?? 'Buy', p.share, p.price, fee)
  }

  const warnings = []
  if (!order) warnings.push('Could not read Buy/Sell — please set it.')
  if (!p.ticker) warnings.push('Could not read the ticker.')
  if (p.share == null) warnings.push('Could not read the share count.')
  if (p.price == null) warnings.push('Could not read the executed price.')
  if (!p.date) warnings.push('Could not read the date.')
  if (p.statedGross != null && hasCore) {
    const gross = p.share * p.price
    if (Math.abs(gross - p.statedGross) > 0.05) {
      warnings.push(
        `Shares × price = ${gross.toFixed(2)} but the slip's Stock Amount is ${p.statedGross.toFixed(2)} — please check the numbers.`,
      )
    }
  }

  const row = {
    date: p.date ?? '',
    order: order ?? 'Buy',
    ticker: p.ticker ?? '',
    currency: p.currency,
    share: p.share ?? '',
    price: p.price ?? '',
    fee,
    total_cost,
  }
  return { row, parsed: p, warnings }
}
