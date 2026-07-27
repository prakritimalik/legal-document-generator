// app/history/[documentId]/page.tsx
//
// This is a SERVER COMPONENT — no 'use client' at the top.
// It runs on the server, so we can query Prisma directly and call getServerSession().
//
// PURPOSE:
//   This page lets a logged-in user re-open a previously generated document,
//   see the answers they gave, edit them, and generate a new .docx.
//
// ROUTE:
//   /history/[documentId]  — e.g. /history/clx8abc123
//   The [documentId] part is a URL segment. Next.js passes it to us via `params`.
//
// FLOW:
//   1. Check session — redirect to /login if not logged in
//   2. Load the document from the DB by its id
//   3. Verify the document belongs to this user — redirect to /history if not
//   4. Render TemplateForm with the saved answers pre-filled

import { getServerSession } from 'next-auth'
import { redirect } from 'next/navigation'
import Link from 'next/link'
import { ArrowLeft } from 'lucide-react'

import { authOptions } from '@/app/api/auth/[...nextauth]/route'
import { prisma } from '@/lib/prisma'
import TemplateForm from '@/app/dashboard/[templateId]/TemplateForm'
import Nav from '@/app/components/Nav'

// ---------------------------------------------------------------------------
// Type — mirrors the Question shape used inside TemplateForm
// ---------------------------------------------------------------------------
interface Question {
  id: string
  label: string
  type: string
  required: boolean
}

// ---------------------------------------------------------------------------
// Props — Next.js passes URL params to page components automatically.
// ---------------------------------------------------------------------------
interface EditDocumentPageProps {
  params: { documentId: string }
}

export default async function EditDocumentPage({ params }: EditDocumentPageProps) {

  // -------------------------------------------------------------------------
  // Step 1: Auth check
  // -------------------------------------------------------------------------
  const session = await getServerSession(authOptions)

  if (!session) {
    redirect('/login')
  }

  // -------------------------------------------------------------------------
  // Step 2: Load the document AND its parent template from the database
  // -------------------------------------------------------------------------
  const doc = await prisma.generatedDocument.findUnique({
    where: {
      id: params.documentId,
    },
    include: {
      template: {
        select: {
          name: true,
          questions: true,
          templateBody: true,
        },
      },
    },
  })

  // -------------------------------------------------------------------------
  // Step 3: Ownership check
  // -------------------------------------------------------------------------
  // Two cases where we redirect away:
  //   a) doc is null — that id doesn't exist in the database at all
  //   b) doc.userId !== session.user.id — the document exists but belongs
  //      to a different user. We must NEVER show another user's document.
  //
  // In both cases we redirect to /history silently — we don't tell the user
  // whether the document exists (that would leak information).
  if (!doc || doc.userId !== session.user.id) {
    redirect('/history')
  }

  // -------------------------------------------------------------------------
  // Step 4: Render
  // -------------------------------------------------------------------------
  const questions = doc.template.questions as unknown as Question[]
  const answers   = doc.answers as unknown as Record<string, string>

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-950">

      <Nav />

      {/* ------------------------------------------------------------------ */}
      {/* Main content                                                        */}
      {/* ------------------------------------------------------------------ */}
      <main className="max-w-6xl mx-auto px-6 py-10">

        {/* Page heading + back link */}
        <div className="mb-8">

          <Link
            href="/history"
            prefetch={false}
            className="text-sm text-teal-600 dark:text-teal-400 hover:text-teal-800 dark:hover:text-teal-300 font-medium transition-colors inline-flex items-center gap-1 mb-3"
          >
            <ArrowLeft size={14} />
            Back to My Documents
          </Link>

          <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
            Edit Document
          </h2>

          <p className="mt-1 text-gray-500 dark:text-gray-400 text-sm">
            Editing: <span className="font-medium text-gray-700 dark:text-gray-300">{doc.template.name}</span>
            {' '}— update the fields below and click Generate Document to create a new version.
          </p>

        </div>

        {/* ---------------------------------------------------------------- */}
        {/* The TemplateForm                                                  */}
        {/* ---------------------------------------------------------------- */}
        {/*
          We reuse the exact same form that the /dashboard/[templateId] page uses.
          The only difference is that we pass `initialAnswers` — the answers
          the user gave when they first generated this document.

          When the user clicks "Generate Document", it still POSTs to
          /api/documents/generate and creates a brand-new .docx file.
          The old document row in the DB is NOT modified — each generation
          creates a new record. This is intentional: it preserves history.
        */}
        <TemplateForm
          templateId={doc.templateId}
          questions={questions}
          templateBody={doc.template.templateBody}
          initialAnswers={answers}
        />

      </main>
    </div>
  )
}
