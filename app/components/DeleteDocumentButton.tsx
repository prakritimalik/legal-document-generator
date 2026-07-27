'use client'
// Triggers a confirm dialog, then DELETEs the document via the API route
// and refreshes the (server-rendered) history list to reflect the removal.
// router.refresh() is safe to use here — unlike on the generate form, this
// component has no local "just succeeded" state of its own that a refresh
// could clobber.

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Trash2 } from 'lucide-react'
import { ConfirmDialog } from './ConfirmDialog'

export function DeleteDocumentButton({
  documentId,
  documentLabel,
}: {
  documentId: string
  documentLabel: string // e.g. "Civil Complaint — Jane Doe", shown in the confirmation copy
}) {
  const router = useRouter()
  const [open, setOpen] = useState(false)
  const [isDeleting, setIsDeleting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function handleConfirm() {
    setIsDeleting(true)
    setError(null)

    try {
      const response = await fetch(`/api/documents/${documentId}`, {
        method: 'DELETE',
      })

      if (!response.ok) {
        const data = await response.json().catch(() => ({}))
        throw new Error(data.error || 'Failed to delete document')
      }

      setOpen(false)
      router.refresh()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong')
    } finally {
      setIsDeleting(false)
    }
  }

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        aria-label="Delete document"
        title="Delete"
        className="p-2 rounded-lg text-red-600 dark:text-red-400
                   hover:bg-red-50 dark:hover:bg-red-500/10
                   transition-colors"
      >
        <Trash2 size={14} />
      </button>

      <ConfirmDialog
        open={open}
        title="Delete this document?"
        description={`"${documentLabel}" will be permanently deleted. This can't be undone.`}
        confirmLabel="Delete"
        isLoading={isDeleting}
        error={error}
        onConfirm={handleConfirm}
        onCancel={() => {
          setOpen(false)
          setError(null)
        }}
      />
    </>
  )
}
