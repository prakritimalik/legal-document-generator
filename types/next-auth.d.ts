// Augments next-auth's built-in types with the `id` field we add to the
// session/token in lib/auth.ts's jwt/session callbacks. Without this, code
// reading session.user.id or token.id doesn't type-check.

import type { DefaultSession } from 'next-auth'
import 'next-auth'
import 'next-auth/jwt'

declare module 'next-auth' {
  interface Session {
    user: {
      id: string
    } & DefaultSession['user']
  }

  interface User {
    id: string
  }
}

declare module 'next-auth/jwt' {
  interface JWT {
    id: string
  }
}
