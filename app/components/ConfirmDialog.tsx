'use client'
// A small reusable "are you sure?" modal. Not tied to documents specifically —
// takes its copy and confirm action as props so it could be reused for any
// other destructive action later.

import { Loader2 } from 'lucide-react'
import { Alert, Button, Card } from './ui'

interface ConfirmDialogProps {
  open: boolean
  title: string
  description: string
  confirmLabel?: string
  isLoading?: boolean
  error?: string | null
  onConfirm: () => void
  onCancel: () => void
}

export function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel = 'Confirm',
  isLoading = false,
  error,
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  if (!open) return null

  return (
    // Backdrop — clicking it dismisses the dialog, same pattern as the
    // login/signup "click outside" behavior.
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4 animate-fade-in"
      onClick={onCancel}
    >
      <Card
        className="w-full max-w-sm p-6 shadow-lg"
        onClick={(e) => e.stopPropagation()}
      >
        <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">{title}</h2>
        <p className="text-sm text-gray-500 dark:text-gray-400 mb-4">{description}</p>

        {error && (
          <div className="mb-4">
            <Alert variant="error">{error}</Alert>
          </div>
        )}

        <div className="flex items-center justify-end gap-3">
          <Button variant="outline" onClick={onCancel} disabled={isLoading}>
            Cancel
          </Button>
          <Button variant="danger" onClick={onConfirm} disabled={isLoading}>
            {isLoading && <Loader2 size={16} className="animate-spin" />}
            {isLoading ? 'Deleting…' : confirmLabel}
          </Button>
        </div>
      </Card>
    </div>
  )
}
