// app/api/documents/[documentId]/route.ts
//
// DELETE /api/documents/[documentId]
//
// WHAT THIS ROUTE DOES:
//   1. Checks the session — only logged-in users can delete documents
//   2. Loads the document and verifies it belongs to the requesting user
//   3. Removes the .docx file from disk (best-effort — a missing file
//      shouldn't block removing the database record)
//   4. Deletes the GeneratedDocument row
//
// Ownership check follows the same pattern as /history/[documentId]/page.tsx:
// look the document up by id, then compare userId against the session,
// rather than trusting anything in the request body/URL about who owns it.

import { getServerSession } from 'next-auth'
import { authOptions } from '@/app/api/auth/[...nextauth]/route'
import { prisma } from '@/lib/prisma'
import fs from 'fs/promises'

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

    // Best-effort file removal — if the file's already gone (or was never
    // written, e.g. from a partial failure), that's not a reason to leave
    // the database row behind and confuse the user.
    try {
      await fs.unlink(doc.filePath)
    } catch (fileError) {
      console.error('[documents/delete] Could not remove file from disk:', fileError)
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
