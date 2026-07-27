// app/api/documents/history/route.ts
//
// This is a GET API route that returns the logged-in user's document history.
//
// URL: GET /api/documents/history
//
// What it does:
//   1. Checks if there is a valid session (i.e. the user is logged in)
//   2. If not — returns 401 Unauthorized
//   3. If yes — fetches all GeneratedDocuments for that user from the DB
//   4. Returns a clean list: id, createdAt, fileName, templateName
//
// Why we use getServerSession() here and NOT useSession()?
//   API routes run on the server, not the browser.
//   getServerSession() reads the JWT cookie from the incoming HTTP request.
//   useSession() is a React hook — it only works inside browser components.

import { NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import path from 'path'

import { authOptions } from '@/app/api/auth/[...nextauth]/route'
// authOptions tells getServerSession how our JWT token is structured,
// so it can decode session.user.id correctly.

import { prisma } from '@/lib/prisma'
// Our shared Prisma client — one instance for the whole app.

export async function GET() {
  try {
    // -------------------------------------------------------------------------
    // Step 1: Check if the user is logged in
    // -------------------------------------------------------------------------
    // getServerSession() reads the signed JWT cookie from the request.
    // If the cookie is missing or invalid, it returns null.
    const session = await getServerSession(authOptions)

    if (!session) {
      // 401 = "you need to be logged in to see this"
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    // -------------------------------------------------------------------------
    // Step 2: Fetch documents for this user only
    // -------------------------------------------------------------------------
    // We always filter by userId from the session — never trust a URL param
    // for something like "whose documents to show". Always use the server session.
    //
    // The `include` option is a Prisma join: it fetches the related Template row
    // and pulls in only the `name` field (using `select` inside `include`).
    // This avoids loading the full template body (which can be large).
    //
    // orderBy: { createdAt: 'desc' } means newest documents come first.
    const documents = await prisma.generatedDocument.findMany({
      where: {
        userId: session.user.id, // Only this user's documents
      },
      include: {
        template: {
          select: {
            name: true, // We only need the template name, not the full template
          },
        },
      },
      orderBy: {
        createdAt: 'desc', // Newest first
      },
    })

    // -------------------------------------------------------------------------
    // Step 3: Shape the response
    // -------------------------------------------------------------------------
    // We don't want to return the raw DB row (it has filePath, answers, etc.).
    // Instead we map over the results and return only what the frontend needs.
    //
    // path.basename() extracts just the filename from the full file path.
    // e.g. "/generated/demand-letter-2024-01-15.docx" → "demand-letter-2024-01-15.docx"
    // This is what we'll use to build the download URL on the frontend.
    const result = documents.map((doc) => ({
      id: doc.id,
      createdAt: doc.createdAt,
      fileName: path.basename(doc.filePath), // Just the filename, not the full path
      templateName: doc.template.name,        // e.g. "Demand Letter"
    }))

    return NextResponse.json({ data: result })
  } catch (error) {
    // If anything goes wrong (DB error, etc.), return a generic 500 error.
    // We log the real error on the server so we can debug it.
    console.error('[history/route.ts] Error fetching document history:', error)
    return NextResponse.json({ error: 'Something went wrong' }, { status: 500 })
  }
}
