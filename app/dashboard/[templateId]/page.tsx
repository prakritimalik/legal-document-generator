// app/dashboard/[templateId]/page.tsx
//
// This is a SERVER COMPONENT — no 'use client' at the top.
// It runs on the server when someone visits /dashboard/civil-complaint
// (or demand-letter, or affidavit).
//
// WHAT THIS PAGE DOES:
//   1. Checks that the user is logged in — if not, redirects to /login
//   2. Takes the URL segment (e.g. "civil-complaint") and converts it to a
//      template name (e.g. "Civil Complaint")
//   3. Looks that template up in the database
//   4. Passes the template's questions to <TemplateForm> (a client component)
//      which renders the actual form inputs
//
// WHY split into two files (page.tsx + TemplateForm.tsx)?
// Server Components can't use React hooks (useState, useEffect, etc.) — those
// only work in the browser. So we keep the data-fetching logic here on the
// server, and hand the data off to a Client Component that handles interactivity.

import { getServerSession } from 'next-auth'
import { redirect } from 'next/navigation'
import Link from 'next/link'
import { FileQuestion } from 'lucide-react'
import { authOptions } from '@/app/api/auth/[...nextauth]/route'
import { prisma } from '@/lib/prisma'
import TemplateForm from './TemplateForm'
import Nav from '@/app/components/Nav'
import { Badge } from '@/app/components/ui'
import { EmptyState } from '@/app/components/EmptyState'

// ---------------------------------------------------------------------------
// Helper: slug → display name
// ---------------------------------------------------------------------------
// Next.js gives us the URL segment as a "slug" — lowercase with hyphens.
// For example: "civil-complaint"
// We need to find a template in the database by its display name: "Civil Complaint"
// This function converts between the two.
//
// How it works:
//   "civil-complaint"
//     .split('-')         → ["civil", "complaint"]
//     .map(capitalize)    → ["Civil", "Complaint"]
//     .join(' ')          → "Civil Complaint"

function slugToName(slug: string): string {
  return slug
    .split('-')
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ')
}

// ---------------------------------------------------------------------------
// Page props
// ---------------------------------------------------------------------------
// Next.js automatically passes URL params to the page component via `params`.
// Because this file is inside [templateId]/, the param is called `templateId`.
interface PageProps {
  params: {
    templateId: string // e.g. "civil-complaint"
  }
}

// ---------------------------------------------------------------------------
// Page component
// ---------------------------------------------------------------------------
export default async function TemplatePage({ params }: PageProps) {
  // STEP 1 — Auth check
  // getServerSession reads the JWT cookie and returns the session, or null.
  // Passing authOptions ensures it can decode our custom fields (like user.id).
  const session = await getServerSession(authOptions)

  if (!session) {
    // Not logged in — send them to the login page immediately.
    // redirect() throws internally, so nothing below this line runs.
    redirect('/login')
  }

  // STEP 2 — Convert the URL slug to a template display name
  // params.templateId is whatever segment came after /dashboard/ in the URL.
  const templateName = slugToName(params.templateId)
  // e.g. "civil-complaint" → "Civil Complaint"

  // STEP 3 — Load the template from the database
  // prisma.template.findUnique() returns one record or null.
  // We match on `name` because that's the unique field we seeded.
  const template = await prisma.template.findUnique({
    where: { name: templateName },
  })

  // STEP 4 — Handle the case where no template was found
  // This happens if someone manually types a URL like /dashboard/fake-template.
  if (!template) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-950">
        <Nav />

        {/* Friendly 404-style message centred on the page */}
        <div className="max-w-6xl mx-auto px-6 py-16">
          <EmptyState
            icon={FileQuestion}
            title="Template not found"
            description={`"${templateName}" does not exist. Pick a template from the dashboard.`}
            actionHref="/dashboard"
            actionLabel="Back to Dashboard"
          />
        </div>
      </div>
    )
  }

  // STEP 5 — Render the page
  // We pass template.questions to TemplateForm.
  // The `questions` field is stored as JSON in the database.
  // We cast it to the shape we know it has (from the seed data).
  const questions = template.questions as Array<{
    id: string
    label: string
    type: string      // "text" | "textarea" | "date"
    required: boolean
  }>

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-950">

      <Nav />

      {/* Main content */}
      {/* max-w-6xl gives enough room for the two-column form + preview layout */}
      <main className="max-w-6xl mx-auto px-6 py-10">

        {/* Breadcrumb navigation */}
        <p className="text-sm text-gray-400 dark:text-gray-500 mb-6">
          <Link href="/dashboard" className="hover:underline">Dashboard</Link>
          {' '}&rsaquo;{' '}
          <span className="text-gray-600 dark:text-gray-300">{template.name}</span>
        </p>

        {/* Template header */}
        <div className="mb-8">
          <Badge className="mb-2">{template.category}</Badge>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">{template.name}</h1>
          <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">{template.description}</p>
        </div>

        {/* The form — rendered by a Client Component so it can use useState */}
        {/* We pass the questions array, the template name, the template id, and
            templateBody as props.
            - templateId is needed so the form can tell the API which template to fill
            - templateBody is the raw text with {{placeholders}} used for live preview */}
        <TemplateForm
          questions={questions}
          templateId={template.id}
          templateBody={template.templateBody}
        />

      </main>
    </div>
  )
}
