// app/api/documents/generate/route.ts
//
// WHAT THIS ROUTE DOES:
//   1. Receives POST { templateId, answers } from the frontend form
//   2. Checks the session — only logged-in users can generate documents
//   3. Loads the template from the database
//   4. Builds a .docx file (via lib/docx.ts, shared with the guest route)
//   5. Saves the .docx file to disk in the /generated folder
//   6. Saves a record to the GeneratedDocument table in the database
//   7. Returns { success, filePath, fileName } so the frontend can show a download link
//
// This is the authenticated, persisted counterpart to
// /api/documents/generate-guest — that route builds the same kind of
// document but skips steps 5 and 6 entirely (no disk write, no DB row)
// since there's no account to attach the history to.

import { getServerSession } from 'next-auth'
import { authOptions } from '@/app/api/auth/[...nextauth]/route'
import { prisma } from '@/lib/prisma'
import { buildDocxFileName, renderTemplateToDocx } from '@/lib/docx'
import fs from 'fs/promises'
import path from 'path'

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
    const buffer = await renderTemplateToDocx(template.templateBody, answers)

    // -------------------------------------------------------------------------
    // STEP 5: Save the .docx file to disk
    // -------------------------------------------------------------------------
    const fileName = buildDocxFileName(template.name)

    // path.join builds an absolute path to the generated/ folder.
    // __dirname would not work in Next.js App Router — instead we use
    // process.cwd() which is always the root of the Next.js project.
    const generatedDir = path.join(process.cwd(), 'generated')
    const filePath = path.join(generatedDir, fileName)

    // Make sure the generated/ directory exists (create it if it doesn't)
    await fs.mkdir(generatedDir, { recursive: true })

    // Write the binary buffer to disk as a .docx file
    await fs.writeFile(filePath, buffer)

    // -------------------------------------------------------------------------
    // STEP 6: Save a record to the GeneratedDocument table
    // -------------------------------------------------------------------------
    // This lets us show the user a history of documents they've generated.
    // We store the userId so we can filter by user later (security!).
    await prisma.generatedDocument.create({
      data: {
        userId,       // who generated this document (from the session)
        templateId,   // which template was used
        answers,      // the user's answers (stored as JSON in the DB)
        filePath,     // full path on disk so we can serve the file later
      },
    })

    // -------------------------------------------------------------------------
    // STEP 7: Return success + info the frontend needs to show a download link
    // -------------------------------------------------------------------------
    return Response.json({
      success: true,
      filePath,    // full disk path (useful for debugging)
      fileName,    // just the filename — used to build the download URL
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
