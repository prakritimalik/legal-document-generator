// app/api/auth/[...nextauth]/route.ts
//
// This is the NextAuth "magic" route. The [...nextauth] folder name is a
// Next.js "catch-all" segment — it matches any URL that starts with
// /api/auth/... (e.g. /api/auth/signin, /api/auth/callback, /api/auth/session).
//
// NextAuth handles all those paths automatically once we hand it the config.

import NextAuth from 'next-auth'
import CredentialsProvider from 'next-auth/providers/credentials'
import bcrypt from 'bcryptjs'
import { prisma } from '@/lib/prisma'

// authOptions is the NextAuth configuration object.
// We export it so other server files (API routes, Server Components) can call
// getServerSession(authOptions) to check who is logged in.
export const authOptions = {
  // PROVIDERS — how users can sign in.
  // We're using "Credentials" which means email + password (no OAuth/Google etc.)
  providers: [
    CredentialsProvider({
      name: 'Credentials',

      // These fields appear on NextAuth's built-in sign-in page.
      // We build our own page in /app/login, but these still need to match.
      credentials: {
        email: { label: 'Email', type: 'email' },
        password: { label: 'Password', type: 'password' },
      },

      // authorize() runs when someone tries to log in.
      // It receives the form values (email, password) and must:
      //   - return the user object if credentials are valid
      //   - return null if they are not (NextAuth will show an error)
      async authorize(credentials) {
        // Guard: make sure email and password were actually sent
        if (!credentials?.email || !credentials?.password) {
          return null
        }

        // Look up the user in the database by email
        const user = await prisma.user.findUnique({
          where: { email: credentials.email },
        })

        // If no user found, return null (login fails)
        if (!user) {
          return null
        }

        // bcrypt.compare() checks if the plain-text password the user typed
        // matches the hashed password stored in the DB.
        // We never store plain-text passwords — only hashes.
        const passwordMatch = await bcrypt.compare(
          credentials.password,
          user.password
        )

        if (!passwordMatch) {
          return null
        }

        // Success! Return the user object.
        // NextAuth will put these fields into the session token.
        return {
          id: user.id,
          name: user.name,
          email: user.email,
        }
      },
    }),
  ],

  // CALLBACKS — these let us customise what ends up in the session/token.
  callbacks: {
    // jwt() runs every time a JWT token is created or updated.
    // We copy the user's id into the token here so it's available later.
    async jwt({ token, user }: { token: any; user: any }) {
      if (user) {
        token.id = user.id
      }
      return token
    },

    // session() runs every time getServerSession() is called.
    // We copy the id from the token into session.user so API routes can use it.
    async session({ session, token }: { session: any; token: any }) {
      if (token) {
        session.user.id = token.id as string
      }
      return session
    },
  },

  // PAGES — tell NextAuth to use our custom login page instead of the built-in one.
  pages: {
    signIn: '/login',
  },

  // SESSION strategy: "jwt" means the session is stored in a cookie (no DB table needed).
  session: {
    strategy: 'jwt' as const,
  },
}

// NextAuth returns an object with GET and POST handlers.
// Next.js App Router requires us to export them by name.
const handler = NextAuth(authOptions)
export { handler as GET, handler as POST }
