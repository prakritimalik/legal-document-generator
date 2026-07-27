// app/try/page.tsx
//
// Public template picker — the guest-mode counterpart to /dashboard.
// No session check: anyone can view this page and pick a template.
// Each card links to /try/[templateId], which renders the same form as the
// authenticated flow but posts to the guest API route instead.

import Link from 'next/link'
import { ArrowRight, FileText } from 'lucide-react'
import ThemeToggle from '@/app/components/ThemeToggle'
import { Alert, Badge, Card, buttonStyles } from '@/app/components/ui'
import { TEMPLATE_CARDS } from '@/lib/templateCards'

export default function TryPage() {
  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-950">

      {/* Simplified nav — no user email / logout since there's no account */}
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

      <main className="max-w-6xl mx-auto px-6 py-10">

        <div className="mb-8">
          <Alert variant="info">
            You&apos;re in guest mode. Documents you generate here download directly to your
            device and aren&apos;t saved anywhere.{' '}
            <Link href="/signup" className="underline font-medium">
              Create a free account
            </Link>{' '}
            to keep a history and edit past documents.
          </Alert>
        </div>

        <div className="mb-8">
          <h2 className="text-2xl font-bold text-gray-900 dark:text-white">Try it now</h2>
          <p className="mt-1 text-gray-500 dark:text-gray-400 text-sm">
            Pick a template below — no account required.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {TEMPLATE_CARDS.map((template) => (
            <Card
              key={template.id}
              className="p-6 flex flex-col gap-4 hover:border-teal-300 dark:hover:border-teal-700 transition-colors"
            >
              <div className="flex items-center justify-between">
                <div className="w-9 h-9 flex items-center justify-center rounded-lg bg-teal-50 dark:bg-teal-500/10 text-teal-600 dark:text-teal-400">
                  <template.icon size={18} />
                </div>
                <Badge>{template.category}</Badge>
              </div>

              <h4 className="text-base font-semibold text-gray-900 dark:text-gray-100">
                {template.title}
              </h4>

              <p className="text-sm text-gray-500 dark:text-gray-400 flex-grow">
                {template.description}
              </p>

              <Link
                href={`/try/${template.id}`}
                className="inline-flex items-center justify-center gap-1.5 text-center py-2 px-4 bg-teal-600 hover:bg-teal-500
                           text-white text-sm font-medium rounded-lg transition-colors group"
              >
                Use Template
                <ArrowRight size={15} className="transition-transform group-hover:translate-x-0.5" />
              </Link>
            </Card>
          ))}
        </div>
      </main>
    </div>
  )
}
