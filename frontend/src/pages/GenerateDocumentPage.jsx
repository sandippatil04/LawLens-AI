import { useState } from 'react'
import { FilePlus, Loader2, CheckCircle2 } from 'lucide-react'
import { documentTypes } from '../config'
import { generateDocument } from '../lib/api'

export default function GenerateDocumentPage() {
  const [docType, setDocType] = useState('')
  const [details, setDetails] = useState('')
  const [instructions, setInstructions] = useState('')
  const [busy, setBusy] = useState(false)
  const [done, setDone] = useState(false)
  const [error, setError] = useState('')

  const run = async () => {
    if (!docType || !details.trim()) return

    setBusy(true)
    setError('')

    try {
      const blob = await generateDocument(
        docType,
        details,
        instructions
      )

      // Create a downloadable Word document
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')

      a.href = url
      a.download = `${docType.replace(/[^a-z0-9]+/gi, '_')}.docx`

      document.body.appendChild(a)
      a.click()
      a.remove()

      URL.revokeObjectURL(url)

      setDone(true)
    } catch (e) {
      setError(e.message || 'Document generation failed')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="mx-auto max-w-2xl px-4 py-6 lg:px-6 lg:py-8">

      <div className="mb-6">
        <h1 className="section-title">
          Generate Document
        </h1>

        <p className="mt-1 text-sm text-muted">
          Create an AI-generated editable legal document through the backend service.
        </p>
      </div>

      {!done ? (
        <div className="card space-y-5 p-6">

          {/* Document Type */}
          <div>
            <label className="label">
              Document Type
            </label>

            <select
              value={docType}
              onChange={(e) => setDocType(e.target.value)}
              className="select"
            >
              <option value="">
                Select a document type…
              </option>

              {documentTypes.map((x) => (
                <option key={x} value={x}>
                  {x}
                </option>
              ))}
            </select>
          </div>

          {/* Details */}
          <div>
            <label className="label">
              Details
            </label>

            <textarea
              value={details}
              onChange={(e) => setDetails(e.target.value)}
              rows={6}
              className="textarea"
              placeholder="Include names, dates, amounts, addresses, parties and relevant terms."
            />
          </div>

          {/* Additional Instructions */}
          <div>
            <label className="label">
              Additional Instructions
            </label>

            <textarea
              value={instructions}
              onChange={(e) => setInstructions(e.target.value)}
              rows={3}
              className="textarea"
              placeholder="Optional drafting instructions."
            />
          </div>

          {/* Error */}
          {error && (
            <p className="text-sm text-danger">
              {error}
            </p>
          )}

          {/* Generate Button */}
          <button
            disabled={!docType || !details.trim() || busy}
            onClick={run}
            className="btn-primary w-full"
          >
            {busy ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Generating…
              </>
            ) : (
              <>
                <FilePlus className="h-4 w-4" />
                Generate & Download Word
              </>
            )}
          </button>

        </div>
      ) : (

        <div className="card p-8 text-center">

          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-success-soft">
            <CheckCircle2 className="h-8 w-8 text-success" />
          </div>

          <h2 className="mt-4 font-serif text-xl font-semibold">
            Word document downloaded
          </h2>

          <p className="mt-1.5 text-sm text-muted">
            Your editable Word document has been downloaded.
            Review the AI-generated draft before using or signing it.
          </p>

          <button
            onClick={() => setDone(false)}
            className="btn-outline mt-6"
          >
            Generate Another
          </button>

        </div>

      )}

    </div>
  )
}