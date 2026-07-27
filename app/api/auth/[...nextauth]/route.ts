// app/api/auth/[...nextauth]/route.ts
//
// This is the NextAuth "magic" route. The [...nextauth] folder name is a
// Next.js "catch-all" segment — it matches any URL that starts with
// /api/auth/... (e.g. /api/auth/signin, /api/auth/callback, /api/auth/session).
//
// NextAuth handles all those paths automatically once we hand it the config
// from lib/auth.ts. This file only wires that config up to GET/POST — route.ts
// files may not export anything else (Next.js's route type-checking rejects it).

import NextAuth from 'next-auth'
import { authOptions } from '@/lib/auth'

const handler = NextAuth(authOptions)
export { handler as GET, handler as POST }
