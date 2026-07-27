// app/api/documents/[documentId]/route.ts
//
// DELETE /api/documents/[documentId]
//
// WHAT THIS ROUTE DOES:
//   1. Checks the session — only logged-in users can delete documents
//   2. Loads the document and verifies it belongs to the requesting user
//   3. Deletes the GeneratedDocument row
//
// Ownership check follows the same pattern as /history/[documentId]/page.tsx:
// look the document up by id, then compare userId against the session,
// rather than trusting anything in the request body/URL about who owns it.
//
// NOTE: there's no .docx file on disk to clean up here — the download route
// regenerates the file on demand from templateId + answers, so deleting the
// DB row is all that's needed.

import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'

export async function DELETE(
  req: Request,
  { params }: { params: { documentId: string } }
) {
  try {
    const session = await getServerSession(authOptions)

    if (!session || !session.user?.id) {
      return Response.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const doc = await prisma.generatedDocument.findUnique({
      where: { id: params.documentId },
    })

    // Same as the edit page: don't distinguish "doesn't exist" from
    // "belongs to someone else" in the response — both just fail as 404.
    if (!doc || doc.userId !== session.user.id) {
      return Response.json({ error: 'Document not found' }, { status: 404 })
    }

    await prisma.generatedDocument.delete({
      where: { id: doc.id },
    })

    return Response.json({ success: true })

  } catch (error) {
    console.error('[documents/delete] Error:', error)
    return Response.json(
      { error: 'Something went wrong while deleting the document' },
      { status: 500 }
    )
  }
}
