import { useRef, useState } from 'react'
import { preprocess, recognize } from '../lib/ocr'
import { slipToTrade } from '../lib/slip'
import TradeForm from './TradeForm'

/**
 * Upload a slip image -> preprocess -> OCR (with progress) -> parse -> show the
 * editable confirm card (TradeForm). Nothing is saved until the user confirms.
 * `onSave(row)` persists; `onClose()` dismisses.
 */
export default function SlipUpload({ onSave, onClose }) {
  const [step, setStep] = useState('upload') // upload | reading | confirm | error
  const [progress, setProgress] = useState(0)
  const [preview, setPreview] = useState(null)
  const [draft, setDraft] = useState(null)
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
      const canvas = await preprocess(file)
      const text = await recognize(canvas, setProgress)
      setDraft(slipToTrade(text))
      setStep('confirm')
    } catch (err) {
      setError(err.message ?? 'Could not read the slip.'); setStep('error')
    }
  }

  if (step === 'confirm' && draft) {
    const notice = (
      <div className="mb-4">
        {preview && (
          <img src={preview} alt="uploaded slip"
            className="mx-auto mb-3 max-h-40 rounded-lg border border-border" />
        )}
        <p className="mb-3 text-center text-xs text-muted">Check the parsed values against the slip, then save.</p>
        {draft.warnings.length > 0 && (
          <div className="rounded-lg border border-highlight/40 bg-highlight/10 px-3 py-2 text-xs text-highlight">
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
    <div className="fixed inset-0 z-50 grid place-items-center bg-black/60 p-4" onClick={onClose}>
      <div className="w-full max-w-lg rounded-xl border border-border bg-surface p-6" onClick={(e) => e.stopPropagation()}>
        <h3 className="mb-4 text-lg font-semibold">Upload a slip</h3>

        {step === 'upload' && (
          <>
            <div
              onDrop={(e) => { e.preventDefault(); handleFile(e.dataTransfer.files?.[0]) }}
              onDragOver={(e) => e.preventDefault()}
              onClick={() => inputRef.current?.click()}
              className="flex cursor-pointer flex-col items-center justify-center gap-1 rounded-xl border-2 border-dashed border-border py-14 text-muted hover:border-accent hover:text-text"
            >
              <span className="text-sm">Drop a Buy/Sell slip image here</span>
              <span className="text-xs">or click to choose a file</span>
            </div>
            <input ref={inputRef} type="file" accept="image/*" className="hidden"
              onChange={(e) => handleFile(e.target.files?.[0])} />
            <p className="mt-3 text-xs text-muted">
              Reads on your device — the image never leaves the browser. You'll confirm the
              parsed numbers before anything is saved.
            </p>
          </>
        )}

        {step === 'reading' && (
          <div className="py-4">
            {preview && <img src={preview} alt="slip preview" className="mx-auto mb-4 max-h-56 rounded-lg border border-border" />}
            <p className="mb-2 text-center text-sm text-muted">Reading slip… {Math.round(progress * 100)}%</p>
            <div className="h-2 w-full overflow-hidden rounded-full bg-bg">
              <div className="h-full bg-accent transition-all" style={{ width: `${Math.round(progress * 100)}%` }} />
            </div>
          </div>
        )}

        {step === 'error' && (
          <div className="py-6 text-center">
            <p className="mb-4 text-sm text-loss">{error}</p>
            <button type="button" onClick={() => setStep('upload')}
              className="cursor-pointer rounded-lg border border-border px-3 py-1.5 text-sm hover:text-text">
              Try again
            </button>
          </div>
        )}

        <div className="mt-4 flex justify-end">
          <button type="button" onClick={onClose}
            className="cursor-pointer rounded-lg border border-border px-4 py-2 text-sm text-muted hover:text-text">
            Cancel
          </button>
        </div>
      </div>
    </div>
  )
}
