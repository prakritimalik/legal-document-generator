// lib/auth.ts
//
// The NextAuth configuration object, shared by:
//   - app/api/auth/[...nextauth]/route.ts (hands it to NextAuth() to build the GET/POST handlers)
//   - every server file that calls getServerSession(authOptions) to check who is logged in
//
// This lives outside app/api/auth/[...nextauth]/route.ts because Next.js App
// Router route.ts files may only export the HTTP method handlers (GET, POST,
// etc.) and a small set of known config fields — exporting anything else
// (like authOptions) fails the build's route type-checking.

import type { Session, User } from 'next-auth'
import type { JWT } from 'next-auth/jwt'
import CredentialsProvider from 'next-auth/providers/credentials'
import bcrypt from 'bcryptjs'
import { prisma } from '@/lib/prisma'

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
    async jwt({ token, user }: { token: JWT; user: User | undefined }) {
      if (user) {
        token.id = user.id
      }
      return token
    },

    // session() runs every time getServerSession() is called.
    // We copy the id from the token into session.user so API routes can use it.
    async session({ session, token }: { session: Session; token: JWT }) {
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
