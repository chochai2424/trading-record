// Browser-only OCR pipeline: preprocess an image on a canvas, then run
// Tesseract.js. Isolated here so it can be swapped (e.g. for a vision API)
// without touching the parser (slip.js) or UI.
import { voteOrderFromRGBA } from './color.js'

/**
 * Draw the image to a canvas, upscale small images, read the order side from
 * the slip's accent color (green→Buy / red→Sell), then convert to grayscale for
 * Tesseract — all in one decode + one pixel pass.
 *
 * Returns { canvas, order } where `order` is 'Buy' | 'Sell' | null (null when
 * the color signal is inconclusive; slip.js then falls back to the OCR text).
 *
 * ponytail: grayscale + upscale only; the raw dark slips already read well.
 * If accuracy drops on tougher images, invert + threshold here is the next knob.
 */
export function preprocess(file) {
  return new Promise((resolve, reject) => {
    const img = new Image()
    const url = typeof file === 'string' ? file : URL.createObjectURL(file)
    img.onload = () => {
      const scale = img.naturalWidth < 1000 ? 2 : 1
      const canvas = document.createElement('canvas')
      canvas.width = img.naturalWidth * scale
      canvas.height = img.naturalHeight * scale
      const ctx = canvas.getContext('2d')
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height)
      const im = ctx.getImageData(0, 0, canvas.width, canvas.height)
      const d = im.data
      // Vote Buy/Sell from the original colors *before* we destroy them.
      const order = voteOrderFromRGBA(d)
      for (let i = 0; i < d.length; i += 4) {
        const g = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2]
        d[i] = d[i + 1] = d[i + 2] = g
      }
      ctx.putImageData(im, 0, 0)
      if (typeof file !== 'string') URL.revokeObjectURL(url)
      resolve({ canvas, order })
    }
    img.onerror = () => reject(new Error('Could not load the image.'))
    img.src = url
  })
}

/**
 * OCR an image (File, canvas, or URL) to text. `onProgress` receives 0–1.
 * Tesseract.js downloads its English language data (~a few MB) from a CDN on
 * first use, so the first call is slower and needs network.
 */
export async function recognize(input, onProgress) {
  const { default: Tesseract } = await import('tesseract.js')
  const { data } = await Tesseract.recognize(input, 'eng', {
    logger: (m) => {
      if (m.status === 'recognizing text' && onProgress) onProgress(m.progress)
    },
  })
  return data.text
}
