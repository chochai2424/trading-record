import { useRef, useState } from 'react'
import { preprocess, recognize } from '../lib/ocr'
import { slipToTrade } from '../lib/slip'
import TradeForm from './TradeForm'
import { IconUpload, IconArrowUpRight, IconArrowDownRight } from './icons'

/**
 * Upload a slip image -> preprocess (grayscale + read Buy/Sell from accent
 * colour) -> OCR (with progress) -> parse -> show the editable confirm card
 * (TradeForm). Nothing is saved until the user confirms.
 * `onSave(row)` persists; `onClose()` dismisses.
 */
export default function SlipUpload({ onSave, onClose }) {
  const [step, setStep] = useState('upload') // upload | reading | confirm | error
  const [progress, setProgress] = useState(0)
  const [preview, setPreview] = useState(null)
  const [draft, setDraft] = useState(null)
  const [detected, setDetected] = useState(null) // 'Buy' | 'Sell' | null
  const [error, setError] = useState(null)
  const inputRef = useRef(null)

  async function handleFile(file) {
    if (!file) return
    if (!file.type.startsWith('image/')) {
      setError('Please choose an image file.'); setStep('error'); return
    }
    setError(null)
    setPreview(URL.createObjectURL(file))
    setStep('reading'); setProgress(0)
    try {
      const { canvas, order } = await preprocess(file)
      setDetected(order)
      const text = await recognize(canvas, setProgress)
      setDraft(slipToTrade(text, order))
      setStep('confirm')
    } catch (err) {
      setError(err.message ?? 'Could not read the slip.'); setStep('error')
    }
  }

  if (step === 'confirm' && draft) {
    const OrderIcon = detected === 'Sell' ? IconArrowDownRight : IconArrowUpRight
    const notice = (
      <div className="mb-4">
        {preview && (
          <img src={preview} alt="uploaded slip"
            className="mx-auto mb-3 max-h-40 rounded-xl border border-border" />
        )}
        {detected && (
          <div className="mx-auto mb-3 flex w-fit items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold"
            style={detected === 'Sell'
              ? { background: 'rgba(255,107,122,0.14)', color: '#FF6B7A' }
              : { background: 'rgba(94,244,144,0.14)', color: '#5EF490' }}>
            <OrderIcon width={13} height={13} />
            Detected {detected} from slip colour
          </div>
        )}
        <p className="mb-3 text-center text-xs text-muted">Check the parsed values against the slip, then save.</p>
        {draft.warnings.length > 0 && (
          <div className="rounded-xl border border-highlight/40 bg-highlight/10 px-3 py-2 text-xs text-highlight">
            <p className="mb-1 font-medium">Couldn't read everything — please fix:</p>
            <ul className="list-disc pl-4">
              {draft.warnings.map((w) => <li key={w}>{w}</li>)}
            </ul>
          </div>
        )}
      </div>
    )
    return (
      <TradeForm
        initial={draft.row}
        title="Confirm parsed slip"
        notice={notice}
        onSave={onSave}
        onClose={onClose}
      />
    )
  }

  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-black/70 p-4 backdrop-blur-sm" onClick={onClose}>
      <div className="glass w-full max-w-lg p-6" onClick={(e) => e.stopPropagation()}>
        <h3 className="mb-4 text-lg font-bold">Upload a slip</h3>

        {step === 'upload' && (
          <>
            <div
              onDrop={(e) => { e.preventDefault(); handleFile(e.dataTransfer.files?.[0]) }}
              onDragOver={(e) => e.preventDefault()}
              onClick={() => inputRef.current?.click()}
              className="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-border bg-bg2/40 py-14 text-muted transition-colors hover:border-dime/60 hover:text-text"
            >
              <span className="grid h-11 w-11 place-items-center rounded-full bg-dime-soft text-dime">
                <IconUpload width={20} height={20} />
              </span>
              <span className="text-sm font-medium">Drop a Buy/Sell slip image here</span>
              <span className="text-xs">or click to choose a file</span>
            </div>
            <input ref={inputRef} type="file" accept="image/*" className="hidden"
              onChange={(e) => handleFile(e.target.files?.[0])} />
            <p className="mt-3 text-xs text-muted">
              Reads on your device — the image never leaves the browser. Buy/Sell is read from
              the slip's colour; you'll confirm the parsed numbers before anything is saved.
            </p>
          </>
        )}

        {step === 'reading' && (
          <div className="py-4">
            {preview && <img src={preview} alt="slip preview" className="mx-auto mb-4 max-h-56 rounded-xl border border-border" />}
            <p className="mb-2 text-center text-sm text-muted">Reading slip… {Math.round(progress * 100)}%</p>
            <div className="h-2 w-full overflow-hidden rounded-full bg-bg2">
              <div className="h-full bg-gradient-to-r from-dime to-dime-deep transition-all" style={{ width: `${Math.round(progress * 100)}%` }} />
            </div>
          </div>
        )}

        {step === 'error' && (
          <div className="py-6 text-center">
            <p className="mb-4 text-sm text-loss">{error}</p>
            <button type="button" onClick={() => setStep('upload')}
              className="btn-ghost cursor-pointer">
              Try again
            </button>
          </div>
        )}

        <div className="mt-4 flex justify-end">
          <button type="button" onClick={onClose} className="btn-ghost cursor-pointer">
            Cancel
          </button>
        </div>
      </div>
    </div>
  )
}
