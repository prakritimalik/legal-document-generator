'use client'
// ^^^ This directive tells Next.js this component runs in the BROWSER, not on the server.
// Client Components can use React hooks (useState, useEffect, etc.) and handle
// user interactions like typing into inputs and submitting forms.

// app/dashboard/[templateId]/TemplateForm.tsx
//
// WHAT THIS COMPONENT DOES:
//   - Receives the template's questions and id as props from the Server Component
//   - Renders one input field per question
//   - Tracks all answers in a single state object as the user types
//   - On submit, POSTs answers to /api/documents/generate to create a .docx file
//   - Shows a loading spinner while the server is working
//   - On success, shows a download link so the user can save their document
//   - On error, shows a clear error message

import { useState } from 'react'
import { Download, Loader2 } from 'lucide-react'
import { Alert, Button, Card, buttonStyles } from '@/app/components/ui'

// ---------------------------------------------------------------------------
// Type definitions
// ---------------------------------------------------------------------------
// This describes the shape of each question object we receive from the database.
interface Question {
  id: string        // e.g. "plaintiff_name" — used as the key in our answers object
  label: string     // e.g. "What is the plaintiff's full legal name?" — shown as the label
  type: string      // "text" | "textarea" | "date" — determines which input element to render
  required: boolean // whether the field must be filled before submitting
}

// This describes the props this component receives from its parent (page.tsx).
interface TemplateFormProps {
  questions: Question[]
  templateId: string    // the database ID — sent to the API so it knows which template to use
  templateBody: string  // the raw template text with {{placeholders}} — used for live preview
  // Optional: when editing a previously generated document, the saved answers are
  // passed in here so the form is pre-filled instead of starting blank.
  initialAnswers?: Record<string, string>
  // When true, this form is being used from the public /try pages — no
  // account exists, so we hit /api/documents/generate-guest instead, which
  // streams the .docx straight back instead of saving it and returning JSON.
  guestMode?: boolean
}

// ---------------------------------------------------------------------------
// Helper: today's date formatted as "YYYY-MM-DD"
// ---------------------------------------------------------------------------
// The HTML date input's `max` prop must be in YYYY-MM-DD format.
// new Date().toISOString() returns something like "2024-07-06T14:30:00.000Z"
// .split('T')[0] grabs just "2024-07-06"
const TODAY = new Date().toISOString().split('T')[0]

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------
export default function TemplateForm({ questions, templateId, templateBody, initialAnswers, guestMode = false }: TemplateFormProps) {
  // STATE: a single object that maps question id → the user's answer string.
  const seedAnswers = questions.reduce<Record<string, string>>((acc, q) => {
    acc[q.id] = initialAnswers?.[q.id] ?? ''
    return acc
  }, {})

  // useState stores the answers and gives us a setter function.
  const [answers, setAnswers] = useState<Record<string, string>>(seedAnswers)

  // STATE: which required fields are currently empty — populated on submit attempt,
  // and cleared per-field as the user fixes them. Drives the red border + inline message.
  const [fieldErrors, setFieldErrors] = useState<Record<string, boolean>>({})

  // STATE: tracks whether we are currently waiting for the server to respond.
  const [isLoading, setIsLoading] = useState(false)

  // STATE: if the server returns a filename, we store it here.
  const [downloadFileName, setDownloadFileName] = useState<string | null>(null)

  // STATE: the saved document's id — used to build the download URL for the
  // authenticated (non-guest) flow, since the download route regenerates the
  // .docx on demand from templateId + answers rather than reading a saved file.
  const [downloadDocumentId, setDownloadDocumentId] = useState<string | null>(null)

  // STATE: guest mode gets the .docx bytes directly in the response instead
  // of a filename to build a /download URL from — this holds the blob URL
  // for that file so the "Download" link and the auto-download both work.
  const [guestDownloadUrl, setGuestDownloadUrl] = useState<string | null>(null)

  // STATE: if something goes wrong, we store the error message here to show to the user.
  const [errorMessage, setErrorMessage] = useState<string | null>(null)

  // ---------------------------------------------------------------------------
  // Computed: live preview text
  // ---------------------------------------------------------------------------
  const previewText = templateBody.replace(/\{\{(\w+)\}\}/g, (_match, key) => {
    const answer = answers[key]
    if (answer && answer.trim() !== '') {
      return answer
    }
    const friendlyName = key
      .split('_')
      .map((word: string) => word.charAt(0).toUpperCase() + word.slice(1))
      .join(' ')
    return `[${friendlyName}]`
  })

  // ---------------------------------------------------------------------------
  // Handler: called on every keystroke inside any input or textarea
  // ---------------------------------------------------------------------------
  function handleChange(id: string, value: string) {
    setAnswers((prev) => ({
      ...prev,
      [id]: value,
    }))
    // Clear this field's error the moment the user starts fixing it —
    // don't make them resubmit just to see the red border go away.
    if (fieldErrors[id] && value.trim() !== '') {
      setFieldErrors((prev) => ({ ...prev, [id]: false }))
    }
  }

  // ---------------------------------------------------------------------------
  // Handler: called when the user clicks "Generate Document"
  // ---------------------------------------------------------------------------
  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()

    // -----------------------------------------------------------------------
    // CLIENT-SIDE VALIDATION — check required fields before hitting the server
    // -----------------------------------------------------------------------
    const nextFieldErrors: Record<string, boolean> = {}
    questions
      .filter((q) => q.required)
      .forEach((q) => {
        if (!answers[q.id] || answers[q.id].trim() === '') {
          nextFieldErrors[q.id] = true
        }
      })

    if (Object.keys(nextFieldErrors).length > 0) {
      setFieldErrors(nextFieldErrors)
      setErrorMessage('Please fill in all required fields before generating.')
      return
    }

    setFieldErrors({})
    setDownloadFileName(null)
    setDownloadDocumentId(null)
    if (guestDownloadUrl) {
      URL.revokeObjectURL(guestDownloadUrl)
      setGuestDownloadUrl(null)
    }
    setErrorMessage(null)
    setIsLoading(true)

    try {
      const response = await fetch(
        guestMode ? '/api/documents/generate-guest' : '/api/documents/generate',
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ templateId, answers }),
        }
      )

      if (guestMode) {
        // The guest route streams the .docx bytes straight back — a JSON
        // error is only sent when something went wrong (rate limit, 404, etc).
        if (!response.ok) {
          const data = await response.json().catch(() => ({}))
          throw new Error(data.error || 'Failed to generate document')
        }

        const blob = await response.blob()
        const fileName = response.headers.get('X-File-Name') || 'document.docx'
        const url = URL.createObjectURL(blob)
        setGuestDownloadUrl(url)
        setDownloadFileName(fileName)

        // Auto-trigger the download so the user doesn't have to click twice.
        const link = document.createElement('a')
        link.href = url
        link.download = fileName
        link.click()
      } else {
        const data = await response.json()

        if (!response.ok) {
          throw new Error(data.error || 'Failed to generate document')
        }

        setDownloadFileName(data.fileName)
        setDownloadDocumentId(data.id)
      }

    } catch (err) {
      if (err instanceof Error) {
        setErrorMessage(err.message)
      } else {
        setErrorMessage('An unexpected error occurred')
      }
    } finally {
      setIsLoading(false)
    }
  }

  const inputBaseClasses =
    'w-full border rounded-lg px-3 py-2 text-sm text-gray-900 dark:text-white placeholder-gray-400 dark:placeholder-gray-500 bg-white dark:bg-gray-800 focus:outline-none focus:ring-2 focus:border-transparent transition-colors'

  function inputClasses(hasError: boolean) {
    return `${inputBaseClasses} ${
      hasError
        ? 'border-red-300 dark:border-red-500/50 focus:ring-red-500'
        : 'border-gray-300 dark:border-gray-700 focus:ring-teal-500'
    }`
  }

  return (
    <div className="flex flex-col lg:flex-row gap-8 items-start">

    {/* ===================================================================
        LEFT COLUMN — The form
    =================================================================== */}
    <form
      onSubmit={handleSubmit}
      className="w-full lg:w-1/2"
    >
      <Card className="p-8 flex flex-col gap-6">
        <h2 className="text-lg font-semibold text-gray-800 dark:text-gray-100">
          Fill in the details
        </h2>

        {/* Loop over each question and render the appropriate input */}
        {questions.map((question) => {
          const hasError = !!fieldErrors[question.id]
          return (
            <div key={question.id} className="flex flex-col gap-1.5">

              <label
                htmlFor={question.id}
                className="text-sm font-medium text-gray-700 dark:text-gray-300"
              >
                {question.label}
                {question.required && (
                  <span className="text-red-500 ml-1" aria-label="required">*</span>
                )}
              </label>

              {question.type === 'textarea' ? (
                <textarea
                  id={question.id}
                  name={question.id}
                  required={question.required}
                  rows={5}
                  value={answers[question.id]}
                  onChange={(e) => handleChange(question.id, e.target.value)}
                  className={`${inputClasses(hasError)} resize-y`}
                  placeholder={`Enter ${question.label.toLowerCase().replace('?', '')}`}
                />
              ) : (
                <input
                  id={question.id}
                  name={question.id}
                  type={question.type} // "text" or "date"
                  required={question.required}
                  value={answers[question.id]}
                  onChange={(e) => handleChange(question.id, e.target.value)}
                  max={question.type === 'date' ? TODAY : undefined}
                  className={inputClasses(hasError)}
                  placeholder={
                    question.type === 'date'
                      ? undefined
                      : `Enter ${question.label.toLowerCase().replace('?', '')}`
                  }
                />
              )}

              {hasError && (
                <p className="text-xs text-red-600 dark:text-red-400">This field is required.</p>
              )}
            </div>
          )
        })}

        <hr className="border-gray-100 dark:border-gray-800" />

        {/* -------------------------------------------------------------------------
            SUCCESS STATE — shown after a document is successfully generated
        --------------------------------------------------------------------------- */}
        {downloadFileName && (
          <Alert
            variant="success"
            action={
              <a
                href={
                  guestMode
                    ? guestDownloadUrl ?? '#'
                    : `/api/documents/download?id=${downloadDocumentId ?? ''}`
                }
                download={downloadFileName}
                className={buttonStyles('primary', 'sm')}
              >
                <Download size={14} />
                Download
              </a>
            }
          >
            <p className="font-medium">Document generated successfully</p>
            <p className="text-xs opacity-80">{downloadFileName}</p>
            {guestMode && (
              <p className="text-xs opacity-70 mt-1">
                This was generated in guest mode and wasn&apos;t saved anywhere — sign up to keep a history.
              </p>
            )}
          </Alert>
        )}

        {/* -------------------------------------------------------------------------
            ERROR STATE — shown when something goes wrong
        --------------------------------------------------------------------------- */}
        {errorMessage && <Alert variant="error">{errorMessage}</Alert>}

        {/* Submit / loading button row */}
        <div className="flex items-center justify-between">
          <p className="text-xs text-gray-400 dark:text-gray-500">
            * Required fields
          </p>
          <Button type="submit" disabled={isLoading}>
            {isLoading && <Loader2 size={16} className="animate-spin" />}
            {isLoading ? 'Generating...' : 'Generate Document'}
          </Button>
        </div>
      </Card>
    </form>

    {/* ===================================================================
        RIGHT COLUMN — Live document preview
    =================================================================== */}
    <div className="w-full lg:w-1/2 lg:sticky lg:top-24">

      {/* Preview panel header */}
      <div className="flex items-center justify-between mb-3">
        <h2 className="text-lg font-semibold text-gray-800 dark:text-gray-100">Live Preview</h2>
        <span className="text-xs text-gray-400 dark:text-gray-500 bg-gray-100 dark:bg-gray-800 px-2 py-1 rounded">
          Updates as you type
        </span>
      </div>

      {/* The preview box — styled to look like a paper document */}
      <div
        className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-200 dark:border-gray-800 p-8 min-h-[400px]
                   font-serif text-gray-800 dark:text-gray-200 text-sm leading-relaxed overflow-auto"
      >
        {previewText.split('\n').map((line, lineIndex) => {
          if (line.trim() === '') {
            return <br key={lineIndex} />
          }

          const parts = line.split(/(\[[^\]]+\])/)

          return (
            <p key={lineIndex} className="mb-1">
              {parts.map((part, partIndex) => {
                if (part.startsWith('[') && part.endsWith(']')) {
                  return (
                    <span key={partIndex} className="text-gray-400 dark:text-gray-600 italic">
                      {part}
                    </span>
                  )
                }
                return <span key={partIndex}>{part}</span>
              })}
            </p>
          )
        })}
      </div>

    </div>

    </div>
  )
}
