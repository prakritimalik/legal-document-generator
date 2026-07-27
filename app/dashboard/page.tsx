// app/dashboard/page.tsx
//
// This is a SERVER COMPONENT — no 'use client' at the top.
// Server Components run on the server at request time, not in the browser.
// That means we can safely call getServerSession() here to read the session
// cookie and know who is logged in — without any API round-trip.
//
// Flow:
//   1. Next.js receives a request for /dashboard
//   2. This file runs on the server
//   3. We check if a valid session exists
//   4. If not — redirect to /login
//   5. If yes — render the page with the user's name and template cards

import { getServerSession } from 'next-auth'
import { redirect } from 'next/navigation'
// redirect() from next/navigation works in Server Components.
// It immediately stops rendering and sends the browser to a different URL.

import { authOptions } from '@/app/api/auth/[...nextauth]/route'
// We import authOptions so getServerSession knows how to decode our JWT cookie.
// Without passing authOptions, it can't read our custom session fields (like user.id).

import Link from 'next/link'
import { ArrowRight } from 'lucide-react'
import Nav from '@/app/components/Nav'
import { Badge, Card } from '@/app/components/ui'
import { TEMPLATE_CARDS } from '@/lib/templateCards'

// ---------------------------------------------------------------------------
// Page component
// ---------------------------------------------------------------------------
// Async Server Components can use await directly — no useEffect or fetch hooks needed.
export default async function DashboardPage() {
  // getServerSession() reads the session from the signed JWT cookie in the request.
  // Passing authOptions tells it how our tokens are structured (see route.ts).
  const session = await getServerSession(authOptions)

  // If there is no session (user is not logged in), send them to /login.
  // redirect() throws internally — everything below it only runs if authenticated.
  if (!session) {
    redirect('/login')
  }

  // At this point we know the user is logged in.
  // session.user.name comes from the JWT token we built in authOptions callbacks.
  const userName = session.user?.name ?? 'there'

  return (
    // Outer wrapper: light gray background, full screen height
    <div className="min-h-screen bg-gray-50 dark:bg-gray-950">

      <Nav />

      {/* Main content area — centered, with padding */}
      <main className="max-w-6xl mx-auto px-6 py-10">

        {/* Welcome message */}
        <div className="mb-8">
          <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
            Welcome, {userName}
          </h2>
          <p className="mt-1 text-gray-500 dark:text-gray-400 text-sm">
            Choose a template below to get started generating your legal document.
          </p>
        </div>

        {/* Section heading for the template grid */}
        <h3 className="text-sm font-semibold text-gray-400 dark:text-gray-500 uppercase tracking-wide mb-4">
          Available Templates
        </h3>

        {/* Template cards grid
            On small screens: 1 column
            On medium screens and up: 3 columns side by side */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">

          {/* Loop over each template and render a card */}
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

              {/* Template title */}
              <h4 className="text-base font-semibold text-gray-900 dark:text-gray-100">
                {template.title}
              </h4>

              {/* Short description — text-sm and muted color to keep it secondary */}
              <p className="text-sm text-gray-500 dark:text-gray-400 flex-grow">
                {template.description}
              </p>

              {/* "Use Template" button
                  href points to /dashboard/[templateId] — we'll build that page next. */}
              <Link
                href={`/dashboard/${template.id}`}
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
