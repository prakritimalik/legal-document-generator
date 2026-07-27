// app/api/documents/download/route.ts
//
// WHAT THIS ROUTE DOES:
//   1. Accepts GET /api/documents/download?file=Civil-Complaint-1234567890.docx
//   2. Checks session — only logged-in users can download files
//   3. Reads the .docx file from the /generated folder on disk
//   4. Returns the file as a proper download response with the right headers
//
// WHY a separate download route?
//   Files in the /generated folder are NOT inside /public, so Next.js does not
//   serve them automatically. We need a route that reads the file from disk and
//   streams it back with the correct Content-Type header so the browser knows
//   to download it as a Word document.

import { getServerSession } from 'next-auth'
import { authOptions } from '@/app/api/auth/[...nextauth]/route'
import fs from 'fs/promises'
import path from 'path'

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
    // STEP 2: Get the filename from the URL query string
    // -------------------------------------------------------------------------
    // The frontend calls: /api/documents/download?file=Civil-Complaint-123.docx
    // We use the URL constructor to parse the request URL and extract the param.
    const { searchParams } = new URL(req.url)
    const fileName = searchParams.get('file')

    if (!fileName) {
      return Response.json({ error: 'Missing file parameter' }, { status: 400 })
    }

    // -------------------------------------------------------------------------
    // STEP 3: Security check — prevent path traversal attacks
    // -------------------------------------------------------------------------
    // A malicious user could pass "file=../../.env" to read sensitive files.
    // path.basename() strips any directory components and returns just the
    // filename, so "../../.env" becomes ".env" — and since .env won't be in
    // the generated/ folder, the read will safely fail.
    //
    // We also block any slash characters as an extra precaution.
    const safeFileName = path.basename(fileName)

    if (safeFileName !== fileName || fileName.includes('/') || fileName.includes('\\')) {
      return Response.json({ error: 'Invalid file name' }, { status: 400 })
    }

    // -------------------------------------------------------------------------
    // STEP 4: Build the full disk path and read the file
    // -------------------------------------------------------------------------
    const generatedDir = path.join(process.cwd(), 'generated')
    const filePath = path.join(generatedDir, safeFileName)

    // Read the file into memory as a Buffer (binary data)
    let fileBuffer: Buffer
    try {
      fileBuffer = await fs.readFile(filePath)
    } catch {
      // If the file doesn't exist, return 404
      return Response.json({ error: 'File not found' }, { status: 404 })
    }

    // -------------------------------------------------------------------------
    // STEP 5: Return the file with correct headers
    // -------------------------------------------------------------------------
    // Content-Type tells the browser WHAT kind of file this is.
    //   "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
    //   is the official MIME type for .docx files.
    //
    // Content-Disposition tells the browser HOW to handle it.
    //   "attachment" means "download this file" (not open it in the browser).
    //   filename= sets the default name that appears in the Save dialog.
    //
    // NOTE: Buffer.buffer is the ArrayBuffer backing the WHOLE allocation,
    // not just this Buffer's view of it — for small buffers, Node pools
    // several allocations into one shared ArrayBuffer, so byteOffset can be
    // > 0 and byteLength can be smaller than the pool. Slicing by
    // byteOffset/byteLength is what actually gets just this file's bytes;
    // passing `.buffer` directly (as a previous version of this code did)
    // would risk shipping extra, unrelated bytes alongside small files.
    const arrayBuffer = fileBuffer.buffer.slice(
      fileBuffer.byteOffset,
      fileBuffer.byteOffset + fileBuffer.byteLength
    ) as ArrayBuffer

    return new Response(arrayBuffer, {
      status: 200,
      headers: {
        'Content-Type':
          'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        'Content-Disposition': `attachment; filename="${safeFileName}"`,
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
