// lib/prisma.ts
// This file creates a single shared Prisma client for the whole app.
//
// WHY a singleton?
// In Next.js development mode, the server restarts on every file change.
// If we did `new PrismaClient()` directly in each file, we'd create a new
// database connection pool every restart — and quickly run out of connections.
// The singleton pattern reuses the same client across hot-reloads.

import { PrismaClient } from '@prisma/client'

// We use a global variable so the client survives Next.js hot-reloads in dev.
// In production, globalThis values are not shared between requests anyway,
// but `new PrismaClient()` at module scope is called only once per process.
const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined
}

// Reuse the existing client if it exists, otherwise create a new one.
// In Prisma 7, we must pass datasourceUrl explicitly to the constructor.
export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    log: process.env.NODE_ENV === 'development' ? ['query'] : [],
  })

// In development, save the client on the global object so hot-reloads reuse it.
if (process.env.NODE_ENV !== 'production') globalForPrisma.prisma = prisma
