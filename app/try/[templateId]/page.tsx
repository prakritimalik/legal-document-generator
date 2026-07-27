// app/try/[templateId]/page.tsx
//
// Public, unauthenticated counterpart to /dashboard/[templateId]. Same
// template lookup and the same <TemplateForm>, but:
//   - No session check
//   - TemplateForm is rendered with guestMode, so it posts to
//     /api/documents/generate-guest instead and doesn't expect a saved
//     history entry afterwards.

import Link from 'next/link'
import { FileQuestion, FileText } from 'lucide-react'
import { prisma } from '@/lib/prisma'
import TemplateForm from '@/app/dashboard/[templateId]/TemplateForm'
import ThemeToggle from '@/app/components/ThemeToggle'
import { Alert, Badge, buttonStyles } from '@/app/components/ui'
import { EmptyState } from '@/app/components/EmptyState'

function slugToName(slug: string): string {
  return slug
    .split('-')
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ')
}

interface PageProps {
  params: { templateId: string }
}

function TryNav() {
  return (
    <nav className="bg-white dark:bg-gray-900 border-b border-gray-200 dark:border-gray-800 px-6 py-4">
      <div className="max-w-6xl mx-auto flex items-center justify-between">
        <Link
          href="/"
          className="flex items-center gap-2 text-lg font-bold text-teal-700 dark:text-teal-400"
        >
          <FileText size={20} strokeWidth={2.5} />
          LegalDocs
        </Link>
        <div className="flex items-center gap-2 sm:gap-4">
          <ThemeToggle />
          <Link
            href="/login"
            className="text-sm text-gray-600 hover:text-gray-900 dark:text-gray-300 dark:hover:text-white font-medium transition-colors px-2"
          >
            Log in
          </Link>
          <Link href="/signup" className={buttonStyles('primary')}>
            Sign up
          </Link>
        </div>
      </div>
    </nav>
  )
}

export default async function TryTemplatePage({ params }: PageProps) {
  const templateName = slugToName(params.templateId)

  const template = await prisma.template.findUnique({
    where: { name: templateName },
  })

  if (!template) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-950">
        <TryNav />
        <div className="max-w-6xl mx-auto px-6 py-16">
          <EmptyState
            icon={FileQuestion}
            title="Template not found"
            description={`"${templateName}" does not exist. Pick a template from the list.`}
            actionHref="/try"
            actionLabel="Back to Templates"
          />
        </div>
      </div>
    )
  }

  const questions = template.questions as Array<{
    id: string
    label: string
    type: string
    required: boolean
  }>

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-950">
      <TryNav />

      <main className="max-w-6xl mx-auto px-6 py-10">

        <p className="text-sm text-gray-400 dark:text-gray-500 mb-6">
          <Link href="/try" className="hover:underline">Try it</Link>
          {' '}&rsaquo;{' '}
          <span className="text-gray-600 dark:text-gray-300">{template.name}</span>
        </p>

        <div className="mb-6">
          <Alert variant="info">
            Guest mode — this document downloads directly and isn&apos;t saved anywhere.
          </Alert>
        </div>

        <div className="mb-8">
          <Badge className="mb-2">{template.category}</Badge>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">{template.name}</h1>
          <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">{template.description}</p>
        </div>

        <TemplateForm
          questions={questions}
          templateId={template.id}
          templateBody={template.templateBody}
          guestMode
        />

      </main>
    </div>
  )
}
