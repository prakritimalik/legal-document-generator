// app/api/documents/download/route.ts
//
// WHAT THIS ROUTE DOES:
//   1. Accepts GET /api/documents/download?id=<documentId>
//   2. Checks session — only logged-in users can download files
//   3. Loads the GeneratedDocument row and verifies it belongs to this user
//   4. Regenerates the .docx buffer on demand from the saved template +
//      answers (renderTemplateToDocx is pure, so this reproduces the exact
//      same file byte-for-byte)
//   5. Returns the file as a proper download response with the right headers
//
// WHY regenerate instead of reading a saved file from disk?
//   This app runs on serverless functions (Netlify). Local disk there is
//   ephemeral and not shared between invocations, so a file written during
//   "generate" would not reliably still exist by the time "download" runs,
//   possibly on a different instance. Regenerating from the DB row is
//   stateless and works the same everywhere.

import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { renderTemplateToDocx } from '@/lib/docx'

export async function GET(req: Request) {
  try {
    // -------------------------------------------------------------------------
    // STEP 1: Check session — only logged-in users may download files
    // -------------------------------------------------------------------------
    const session = await getServerSession(authOptions)

    if (!session || !session.user?.id) {
      return Response.json({ error: 'Unauthorized' }, { status: 401 })
    }

    // -------------------------------------------------------------------------
    // STEP 2: Get the document id from the URL query string
    // -------------------------------------------------------------------------
    const { searchParams } = new URL(req.url)
    const documentId = searchParams.get('id')

    if (!documentId) {
      return Response.json({ error: 'Missing id parameter' }, { status: 400 })
    }

    // -------------------------------------------------------------------------
    // STEP 3: Load the document + its template, and verify ownership
    // -------------------------------------------------------------------------
    // Same pattern as the DELETE route: don't distinguish "doesn't exist"
    // from "belongs to someone else" — both just 404.
    const doc = await prisma.generatedDocument.findUnique({
      where: { id: documentId },
      include: {
        template: {
          select: { templateBody: true },
        },
      },
    })

    if (!doc || doc.userId !== session.user.id) {
      return Response.json({ error: 'Document not found' }, { status: 404 })
    }

    // -------------------------------------------------------------------------
    // STEP 4: Regenerate the .docx buffer from the saved answers
    // -------------------------------------------------------------------------
    const answers = doc.answers as Record<string, string>
    const buffer = await renderTemplateToDocx(doc.template.templateBody, answers)

    // -------------------------------------------------------------------------
    // STEP 5: Return the file with correct headers
    // -------------------------------------------------------------------------
    // NOTE: Buffer.buffer is the ArrayBuffer backing the WHOLE allocation,
    // not just this Buffer's view of it — for small buffers, Node pools
    // several allocations into one shared ArrayBuffer, so byteOffset can be
    // > 0 and byteLength can be smaller than the pool. Slicing by
    // byteOffset/byteLength is what actually gets just this file's bytes.
    const arrayBuffer = buffer.buffer.slice(
      buffer.byteOffset,
      buffer.byteOffset + buffer.byteLength
    ) as ArrayBuffer

    return new Response(arrayBuffer, {
      status: 200,
      headers: {
        'Content-Type':
          'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        'Content-Disposition': `attachment; filename="${doc.fileName}"`,
        // Tell the browser not to cache downloaded files
        'Cache-Control': 'no-store',
      },
    })

  } catch (error) {
    console.error('[download] Error:', error)
    return Response.json(
      { error: 'Something went wrong while downloading the file' },
      { status: 500 }
    )
  }
}
