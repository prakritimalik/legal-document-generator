// app/api/documents/generate-guest/route.ts
//
// The unauthenticated counterpart to /api/documents/generate — lets a
// portfolio visitor try the product without creating an account.
//
// KEY DIFFERENCES FROM THE AUTHENTICATED ROUTE:
//   - No session check — anyone can call this.
//   - The .docx is streamed straight back in the response body. Nothing is
//     written to disk and no GeneratedDocument row is created — there's no
//     account to own it, so there's nothing to show in a history page later.
//   - Since this is a public, unauthenticated endpoint that does real work
//     (building a document) on every request, it's rate-limited per IP to
//     deter someone from hammering it in a loop.

import { prisma } from '@/lib/prisma'
import { buildDocxFileName, renderTemplateToDocx } from '@/lib/docx'
import { checkRateLimit } from '@/lib/rateLimit'

export async function POST(req: Request) {
  try {
    // -------------------------------------------------------------------------
    // STEP 1: Rate limit by IP — this route has no login to throttle instead
    // -------------------------------------------------------------------------
    const ip = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'unknown'

    if (!checkRateLimit(ip)) {
      return Response.json(
        {
          error:
            'You have hit the guest limit for this hour. Create a free account for unlimited document generation.',
        },
        { status: 429 }
      )
    }

    // -------------------------------------------------------------------------
    // STEP 2: Parse the request body — same shape as the authenticated route
    // -------------------------------------------------------------------------
    const body = await req.json()
    const { templateId, answers } = body as {
      templateId: string
      answers: Record<string, string>
    }

    if (!templateId || !answers) {
      return Response.json(
        { error: 'Missing templateId or answers' },
        { status: 400 }
      )
    }

    // -------------------------------------------------------------------------
    // STEP 3: Load the template — read-only, no different from the auth route
    // -------------------------------------------------------------------------
    const template = await prisma.template.findUnique({
      where: { id: templateId },
    })

    if (!template) {
      return Response.json({ error: 'Template not found' }, { status: 404 })
    }

    // -------------------------------------------------------------------------
    // STEP 4: Build the .docx buffer — nothing touches disk or the database
    // -------------------------------------------------------------------------
    const buffer = await renderTemplateToDocx(template.templateBody, answers)
    const fileName = buildDocxFileName(template.name)

    // -------------------------------------------------------------------------
    // STEP 5: Stream the file straight back in the response
    // -------------------------------------------------------------------------
    // Same content-type/disposition headers as the authenticated download
    // route, plus a custom header so the client can read the filename without
    // parsing Content-Disposition.
    //
    // NOTE: slice by byteOffset/byteLength rather than passing buffer.buffer
    // directly — for small buffers Node pools several allocations into one
    // shared ArrayBuffer, so `.buffer` alone can be larger than this file's
    // actual bytes.
    const arrayBuffer = buffer.buffer.slice(
      buffer.byteOffset,
      buffer.byteOffset + buffer.byteLength
    ) as ArrayBuffer

    return new Response(arrayBuffer, {
      status: 200,
      headers: {
        'Content-Type':
          'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        'Content-Disposition': `attachment; filename="${fileName}"`,
        'X-File-Name': fileName,
        'Cache-Control': 'no-store',
      },
    })

  } catch (error) {
    console.error('[generate-guest] Error:', error)
    return Response.json(
      { error: 'Something went wrong while generating the document' },
      { status: 500 }
    )
  }
}
