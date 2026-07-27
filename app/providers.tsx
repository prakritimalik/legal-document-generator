'use client'
// This file must be a Client Component because SessionProvider uses React context
// under the hood, and context only works in the browser (client side).
//
// The root layout (layout.tsx) is a Server Component by default in Next.js 14.
// Server Components cannot use context or hooks directly.
// The pattern is: keep layout.tsx as a Server Component, and wrap children
// in this thin client "Providers" component.

import { SessionProvider } from 'next-auth/react'

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    // SessionProvider makes the NextAuth session available to any
    // Client Component in the tree via the useSession() hook.
    <SessionProvider>
      {children}
    </SessionProvider>
  )
}
