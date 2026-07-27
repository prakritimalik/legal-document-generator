'use client'
// Client Component so it can highlight the active link via usePathname().

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { FileText } from 'lucide-react'
import LogoutButton from './LogoutButton'
import ThemeToggle from './ThemeToggle'

const LINKS = [
  { href: '/dashboard', label: 'Templates' },
  // prefetch={false}: this list changes every time a document is generated.
  // Next.js prefetches Link targets as soon as they're rendered — often
  // before the user has even filled out a form — so a prefetched copy of
  // /history can go stale the moment a new document is created. Disabling
  // prefetch means every click gets a fresh server render instead of a
  // possibly-stale cached one.
  { href: '/history', label: 'My Documents', prefetch: false },
]

export default function Nav() {
  const pathname = usePathname()

  return (
    <nav className="bg-white/80 dark:bg-gray-900/80 backdrop-blur border-b border-gray-200 dark:border-gray-800 px-6 py-4 sticky top-0 z-10">
      <div className="max-w-6xl mx-auto flex items-center justify-between gap-4">
        <Link
          href="/dashboard"
          className="flex items-center gap-2 text-lg font-bold text-teal-700 dark:text-teal-400"
        >
          <FileText size={20} strokeWidth={2.5} />
          LegalDocs
        </Link>

        <div className="flex items-center gap-1 sm:gap-4">
          {LINKS.map((link) => {
            // Also active on sub-routes (e.g. /dashboard/civil-complaint,
            // /history/abc123), not just the exact list page.
            const active = pathname === link.href || pathname.startsWith(`${link.href}/`)
            return (
              <Link
                key={link.href}
                href={link.href}
                prefetch={link.prefetch}
                className={`hidden sm:inline-block text-sm font-medium px-2 py-1 rounded-md transition-colors ${
                  active
                    ? 'text-teal-700 dark:text-teal-400'
                    : 'text-gray-500 hover:text-gray-900 dark:text-gray-400 dark:hover:text-white'
                }`}
              >
                {link.label}
              </Link>
            )
          })}

          <ThemeToggle />

          <LogoutButton />
        </div>
      </div>
    </nav>
  )
}
