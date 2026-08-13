import * as XLSX from 'xlsx'
import { monthlyPL } from './calc.js'

// Export the ledger to a spreadsheet. Pure row-builders (ledgerRows/monthlyRows)
// are separated from the browser download so they can be unit-checked.

/** Ledger rows in spreadsheet column order. Expects rows already carrying `pl`. */
export function ledgerRows(trades) {
  return trades.map((t) => ({
    Date: t.date,
    Order: t.order,
    Ticker: t.ticker,
    Currency: t.currency,
    Shares: Number(t.share),
    Price: Number(t.price),
    Fee: Number(t.fee),
    'Total cost': Number(t.total_cost),
    'P/L': t.pl == null ? '' : Number(t.pl),
  }))
}

/** Monthly realized P/L rows (currency, month, value). */
export function monthlyRows(trades) {
  const m = monthlyPL(trades)
  const rows = []
  for (const cur of Object.keys(m).sort()) {
    for (const month of Object.keys(m[cur]).sort()) {
      rows.push({ Currency: cur, Month: month, 'Realized P/L': m[cur][month] })
    }
  }
  return rows
}

/** Build a workbook: a Ledger sheet plus a Monthly P/L sheet (when non-empty). */
export function buildWorkbook(trades) {
  const wb = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(ledgerRows(trades)), 'Ledger')
  const mr = monthlyRows(trades)
  if (mr.length) {
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(mr), 'Monthly PL')
  }
  return wb
}

/** Download the ledger + monthly summary as a .xlsx (browser). */
export function exportXlsx(trades, filename = 'trading-record.xlsx') {
  XLSX.writeFile(buildWorkbook(trades), filename)
}

/** Download the ledger as a .csv (browser). */
export function exportCsv(trades, filename = 'trading-record.csv') {
  const csv = XLSX.utils.sheet_to_csv(XLSX.utils.json_to_sheet(ledgerRows(trades)))
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.click()
  URL.revokeObjectURL(url)
}
