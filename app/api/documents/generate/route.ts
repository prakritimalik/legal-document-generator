// app/api/documents/generate/route.ts
//
// WHAT THIS ROUTE DOES:
//   1. Receives POST { templateId, answers } from the frontend form
//   2. Checks the session — only logged-in users can generate documents
//   3. Loads the template from the database
//   4. Builds a .docx file (via lib/docx.ts, shared with the guest route)
//   5. Saves a record to the GeneratedDocument table in the database
//   6. Returns { success, id, fileName } so the frontend can show a download link
//
// NOTE: the .docx bytes themselves are NOT persisted anywhere — only
// templateId + answers are saved. The download route regenerates the exact
// same file on demand via renderTemplateToDocx. This app runs on serverless
// functions (Netlify), where local disk is ephemeral and not shared between
// invocations, so writing the file here and reading it back in a later
// request would not reliably work.
//
// This is the authenticated, persisted counterpart to
// /api/documents/generate-guest — that route builds the same kind of
// document but skips step 5 entirely (no DB row) since there's no account
// to attach the history to.

import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { buildDocxFileName, renderTemplateToDocx } from '@/lib/docx'

export async function POST(req: Request) {
  try {
    // -------------------------------------------------------------------------
    // STEP 1: Check that the user is logged in
    // -------------------------------------------------------------------------
    // getServerSession reads the session cookie and decodes the JWT.
    // We pass authOptions so it knows how our session is configured.
    const session = await getServerSession(authOptions)

    if (!session || !session.user?.id) {
      // 401 Unauthorized — the user is not logged in
      return Response.json({ error: 'Unauthorized' }, { status: 401 })
    }

    // The logged-in user's ID — we'll use this to save the document record
    const userId = session.user.id

    // -------------------------------------------------------------------------
    // STEP 2: Parse the request body
    // -------------------------------------------------------------------------
    // The frontend sends JSON: { templateId: "...", answers: { key: value, ... } }
    const body = await req.json()
    const { templateId, answers } = body as {
      templateId: string
      answers: Record<string, string>
    }

    // Basic validation — make sure we got what we expected
    if (!templateId || !answers) {
      return Response.json(
        { error: 'Missing templateId or answers' },
        { status: 400 }
      )
    }

    // -------------------------------------------------------------------------
    // STEP 3: Load the template from the database
    // -------------------------------------------------------------------------
    // Prisma looks up the template by its primary key (id)
    const template = await prisma.template.findUnique({
      where: { id: templateId },
    })

    if (!template) {
      return Response.json({ error: 'Template not found' }, { status: 404 })
    }

    // -------------------------------------------------------------------------
    // STEP 4: Fill in the template and build the .docx buffer
    // -------------------------------------------------------------------------
    // We render it now purely to validate the template/answers combination
    // still produces a valid document before we save the DB row — the bytes
    // themselves aren't kept.
    await renderTemplateToDocx(template.templateBody, answers)

    const fileName = buildDocxFileName(template.name)

    // -------------------------------------------------------------------------
    // STEP 5: Save a record to the GeneratedDocument table
    // -------------------------------------------------------------------------
    // This lets us show the user a history of documents they've generated,
    // and lets the download route regenerate the .docx on demand from
    // templateId + answers.
    const created = await prisma.generatedDocument.create({
      data: {
        userId,       // who generated this document (from the session)
        templateId,   // which template was used
        answers,      // the user's answers (stored as JSON in the DB)
        fileName,     // display name used to build the download URL
      },
    })

    // -------------------------------------------------------------------------
    // STEP 6: Return success + info the frontend needs to show a download link
    // -------------------------------------------------------------------------
    return Response.json({
      success: true,
      id: created.id, // used to build /api/documents/download?id=...
      fileName,        // just the filename — used for the download attribute
    })

  } catch (error) {
    // Log the full error on the server so we can debug it
    console.error('[generate] Error:', error)
    return Response.json(
      { error: 'Something went wrong while generating the document' },
      { status: 500 }
    )
  }
}
