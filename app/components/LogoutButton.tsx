'use client'
// signOut() is NextAuth's client-side function — it clears the session
// cookie and, with callbackUrl set, redirects the browser afterwards.

import { signOut } from 'next-auth/react'
import { LogOut } from 'lucide-react'

export default function LogoutButton() {
  return (
    <button
      onClick={() => signOut({ callbackUrl: '/' })}
      className="flex items-center gap-1.5 text-sm text-gray-500 hover:text-gray-900 dark:text-gray-400 dark:hover:text-white font-medium transition-colors"
    >
      <LogOut size={15} />
      <span className="hidden sm:inline">Log out</span>
    </button>
  )
}
