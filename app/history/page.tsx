// app/history/page.tsx
//
// This is a SERVER COMPONENT — no 'use client' at the top.
// It runs on the server at request time, so we can:
//   - Call getServerSession() to check who is logged in
//   - Query the Prisma database directly (no need to call our own API route)
//
// Why query Prisma directly instead of calling /api/documents/history?
//   API routes are for the *browser* to call. In a Server Component, we're
//   already on the server — so we can skip the HTTP round-trip and just
//   query the database directly. It's faster and simpler.
//
// Flow:
//   1. Check session — if not logged in, redirect to /login
//   2. Fetch this user's documents from the DB (newest first)
//   3. Render a table with Template, Date, and a Download link per row
//   4. If no documents yet, show a friendly empty state

import { getServerSession } from 'next-auth'
import { redirect } from 'next/navigation'
import path from 'path'
import Link from 'next/link'
import { Download, FileStack, Pencil } from 'lucide-react'

import { authOptions } from '@/app/api/auth/[...nextauth]/route'
import { prisma } from '@/lib/prisma'
import Nav from '@/app/components/Nav'
import { Badge, Card } from '@/app/components/ui'
import { EmptyState } from '@/app/components/EmptyState'
import { DeleteDocumentButton } from '@/app/components/DeleteDocumentButton'

export default async function HistoryPage() {
  // ---------------------------------------------------------------------------
  // Step 1: Auth check
  // ---------------------------------------------------------------------------
  const session = await getServerSession(authOptions)

  if (!session) {
    redirect('/login')
  }

  // ---------------------------------------------------------------------------
  // Step 2: Fetch documents for this user only
  // ---------------------------------------------------------------------------
  // Always filter by session.user.id — never trust user input for ownership.
  const documents = await prisma.generatedDocument.findMany({
    where: {
      userId: session.user.id, // Only this user's documents — always enforced server-side
    },
    include: {
      template: {
        select: {
          name: true,      // Template name for display
          category: true,  // Category for the badge
          questions: true,  // Needed to figure out which answer is the party's name (see below)
        },
      },
    },
    orderBy: {
      createdAt: 'desc', // Newest documents appear at the top of the table
    },
  })

  // ---------------------------------------------------------------------------
  // Step 3: Work out a "who is this for" label for each document
  // ---------------------------------------------------------------------------
  // The list used to show only the template name ("Affidavit", "Affidavit",
  // "Affidavit"...) with no way to tell which document was for which client.
  // Every template's first question asks for a person's name (plaintiff_name,
  // sender_name, affiant_name), so we pull that specific answer back out of
  // the saved `answers` JSON to use as a label — no schema change needed,
  // since the data was already being saved, just not surfaced here.
  function getPartyLabel(doc: (typeof documents)[number]): string | null {
    const questions = doc.template.questions as Array<{ id: string }>
    const firstQuestionId = questions[0]?.id
    if (!firstQuestionId) return null

    const answers = doc.answers as Record<string, string>
    const value = answers[firstQuestionId]
    return value && value.trim() !== '' ? value : null
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-950">

      <Nav />

      {/* ------------------------------------------------------------------ */}
      {/* Main content                                                        */}
      {/* ------------------------------------------------------------------ */}
      <main className="max-w-4xl mx-auto px-6 py-10">

        {/* Page heading */}
        <div className="mb-8">
          <h2 className="text-2xl font-bold text-gray-900 dark:text-white">My Documents</h2>
          <p className="mt-1 text-gray-500 dark:text-gray-400 text-sm">
            All the legal documents you have generated, newest first.
          </p>
        </div>

        {/* ---------------------------------------------------------------- */}
        {/* Empty state — shown when the user has no documents yet           */}
        {/* ---------------------------------------------------------------- */}
        {documents.length === 0 ? (
          <EmptyState
            icon={FileStack}
            title="No documents yet"
            description="You have not generated any legal documents yet. Pick a template to get started."
            actionHref="/dashboard"
            actionLabel="Browse Templates"
          />
        ) : (
          /* ---------------------------------------------------------------- */
          /* Document table — shown when the user has at least one document   */
          /* ---------------------------------------------------------------- */
          <>
          {/* ---------------------------------------------------------------- */}
          {/* Mobile card list — the table below is too wide for small screens */}
          {/* ---------------------------------------------------------------- */}
          <div className="sm:hidden flex flex-col gap-3">
            {documents.map((doc) => {
              const fileName = path.basename(doc.filePath)
              const partyLabel = getPartyLabel(doc)
              const formattedDate = new Date(doc.createdAt).toLocaleDateString('en-US', {
                year: 'numeric',
                month: 'long',
                day: 'numeric',
              })

              return (
                <Card key={doc.id} className="p-4 flex flex-col gap-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-gray-900 dark:text-gray-100 font-medium">
                      {doc.template.name}
                    </span>
                    <Badge>{doc.template.category}</Badge>
                  </div>
                  {partyLabel && (
                    <p className="text-sm text-gray-600 dark:text-gray-300 -mt-2">{partyLabel}</p>
                  )}
                  <p className="text-sm text-gray-500 dark:text-gray-400">{formattedDate}</p>
                  <div className="flex items-center gap-3 pt-1">
                    <a
                      href={`/api/documents/download?file=${encodeURIComponent(fileName)}`}
                      aria-label="Download document"
                      title="Download"
                      className="p-2 rounded-lg text-teal-600 dark:text-teal-400 hover:bg-teal-50 dark:hover:bg-teal-500/10 transition-colors"
                      download={fileName}
                    >
                      <Download size={16} />
                    </a>
                    <Link
                      href={`/history/${doc.id}`}
                      aria-label="Edit document"
                      title="Edit"
                      className="p-2 rounded-lg text-gray-500 dark:text-gray-400
                                 hover:bg-gray-100 dark:hover:bg-gray-800 hover:text-gray-900 dark:hover:text-white
                                 transition-colors"
                    >
                      <Pencil size={14} />
                    </Link>
                    <DeleteDocumentButton
                      documentId={doc.id}
                      documentLabel={partyLabel ? `${doc.template.name} — ${partyLabel}` : doc.template.name}
                    />
                  </div>
                </Card>
              )
            })}
          </div>

          {/* ---------------------------------------------------------------- */}
          {/* Desktop table — hidden on small screens in favor of the cards above */}
          {/* ---------------------------------------------------------------- */}
          <Card className="hidden sm:block overflow-hidden">
            <table className="w-full text-sm">

              {/* Table header row */}
              <thead className="bg-gray-50 dark:bg-gray-800/60 border-b border-gray-200 dark:border-gray-800">
                <tr>
                  <th className="text-left px-6 py-3 text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide">
                    Template
                  </th>
                  <th className="text-left px-6 py-3 text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide">
                    Date Generated
                  </th>
                  <th className="text-left px-6 py-3 text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide">
                    Actions
                  </th>
                </tr>
              </thead>

              {/* Table body — one row per document */}
              <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                {documents.map((doc) => {
                  // path.basename() strips the directory prefix from filePath.
                  const fileName = path.basename(doc.filePath)
                  const partyLabel = getPartyLabel(doc)

                  const formattedDate = new Date(doc.createdAt).toLocaleDateString('en-US', {
                    year: 'numeric',
                    month: 'long',
                    day: 'numeric',
                  })

                  return (
                    <tr key={doc.id} className="hover:bg-gray-50 dark:hover:bg-gray-800/40 transition-colors">

                      {/* Template name + category badge + who it's for */}
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-2">
                          <span className="text-gray-900 dark:text-gray-100 font-medium">
                            {doc.template.name}
                          </span>
                          <Badge>{doc.template.category}</Badge>
                        </div>
                        {partyLabel && (
                          <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">{partyLabel}</p>
                        )}
                      </td>

                      {/* Date the document was generated */}
                      <td className="px-6 py-4 text-gray-500 dark:text-gray-400">
                        {formattedDate}
                      </td>

                      {/* Actions cell */}
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3">

                          {/* PRIMARY ACTION: Download the existing .docx file. */}
                          <a
                            href={`/api/documents/download?file=${encodeURIComponent(fileName)}`}
                            aria-label="Download document"
                            title="Download"
                            className="p-2 rounded-lg text-teal-600 dark:text-teal-400 hover:bg-teal-50 dark:hover:bg-teal-500/10 transition-colors"
                            download={fileName}
                          >
                            <Download size={16} />
                          </a>

                          {/* SECONDARY ACTION: Edit the document. */}
                          <Link
                            href={`/history/${doc.id}`}
                            aria-label="Edit document"
                            title="Edit"
                            className="p-2 rounded-lg text-gray-500 dark:text-gray-400
                                       hover:bg-gray-100 dark:hover:bg-gray-800 hover:text-gray-900 dark:hover:text-white
                                       transition-colors"
                          >
                            <Pencil size={14} />
                          </Link>

                          <DeleteDocumentButton
                            documentId={doc.id}
                            documentLabel={partyLabel ? `${doc.template.name} — ${partyLabel}` : doc.template.name}
                          />

                        </div>
                      </td>

                    </tr>
                  )
                })}
              </tbody>

            </table>
          </Card>
          </>
        )}

      </main>
    </div>
  )
}
