// Order side from slip color. Thai broker slips color-code the trade: Buy is
// mint-green, Sell is red/salmon (headline number + the Buy/Sell label + header
// tint). Reading that accent color is more robust than OCR'ing the word — the
// color is large and unambiguous where thin text can misread.
//
// Pure (takes a flat RGBA array), so it runs in Node for the self-check below
// as well as the browser canvas. Validated against the real buy/sell slips.

const SAT_MIN = 0.35 // ignore greys/near-white/near-black (unsaturated) pixels
const VAL_MIN = 0.35 // ignore very dark pixels
const MIN_VOTES = 40 // too few coloured pixels → no confident call
const MAJORITY = 0.6 // winner needs 60% of the green+red votes

/** Tally vivid green vs red/salmon pixels in an RGBA byte array. */
export function tallyGreenRed(rgba, stride = 4) {
  let green = 0
  let red = 0
  for (let i = 0; i < rgba.length; i += 4 * stride) {
    const r = rgba[i] / 255
    const g = rgba[i + 1] / 255
    const b = rgba[i + 2] / 255
    const max = Math.max(r, g, b)
    const min = Math.min(r, g, b)
    const delta = max - min
    if (max < VAL_MIN || delta / max < SAT_MIN) continue // grey / dark → skip
    // Hue in degrees.
    let h
    if (delta === 0) continue
    else if (max === r) h = 60 * (((g - b) / delta) % 6)
    else if (max === g) h = 60 * ((b - r) / delta + 2)
    else h = 60 * ((r - g) / delta + 4)
    if (h < 0) h += 360
    if (h >= 90 && h <= 170) green++ // greens
    else if (h <= 25 || h >= 330) red++ // reds / salmons
  }
  return { green, red }
}

/**
 * 'Buy' | 'Sell' | null from an RGBA byte array. null when the coloured signal
 * is too weak or too mixed to call — the caller then trusts the OCR text.
 */
export function voteOrderFromRGBA(rgba, stride = 4) {
  const { green, red } = tallyGreenRed(rgba, stride)
  const total = green + red
  if (total < MIN_VOTES) return null
  if (green / total >= MAJORITY) return 'Buy'
  if (red / total >= MAJORITY) return 'Sell'
  return null
}

// --- self-check ---------------------------------------------------------------
// Runnable as `node src/lib/color.js`. Synthetic pixels lock the decision logic;
// the thresholds themselves were tuned on the real buy/sell slips (green≈639 vs
// red≈11 → Buy; red≈584 vs green≈151 → Sell).
// `typeof process` guard first: in the browser bundle `process` is an
// undeclared global, and `process?.…` would throw a ReferenceError at module
// load (optional chaining doesn't save an *undeclared* name). typeof is safe.
if (typeof process !== 'undefined' && import.meta.url === `file://${process.argv?.[1]}`) {
  // Build a flat RGBA array of `n` copies of [r,g,b].
  const fill = (n, [r, g, b]) => {
    const a = new Uint8ClampedArray(n * 4)
    for (let i = 0; i < n * 4; i += 4) {
      a[i] = r; a[i + 1] = g; a[i + 2] = b; a[i + 3] = 255
    }
    return a
  }
  const MINT = [94, 244, 144]
  const SALMON = [255, 107, 122]
  const GREY = [40, 40, 40]
  const assert = (cond, msg) => {
    if (!cond) throw new Error('FAIL: ' + msg)
    console.log('ok -', msg)
  }
  // stride 1 so every synthetic pixel is counted.
  assert(voteOrderFromRGBA(fill(200, MINT), 1) === 'Buy', 'all-mint → Buy')
  assert(voteOrderFromRGBA(fill(200, SALMON), 1) === 'Sell', 'all-salmon → Sell')
  assert(voteOrderFromRGBA(fill(500, GREY), 1) === null, 'all-grey → null (unsaturated)')
  assert(voteOrderFromRGBA(fill(5, MINT), 1) === null, 'too few votes → null')
  // A green-dominant mix (like the buy slip: some red present, green wins big).
  const mix = new Uint8ClampedArray([...fill(180, MINT), ...fill(20, SALMON)])
  assert(voteOrderFromRGBA(mix, 1) === 'Buy', 'green-dominant mix → Buy')
  // A near-even mix is inconclusive → null (trust the OCR text instead).
  const even = new Uint8ClampedArray([...fill(100, MINT), ...fill(90, SALMON)])
  assert(voteOrderFromRGBA(even, 1) === null, 'near-even mix → null')
  console.log('color.js self-check passed.')
}
