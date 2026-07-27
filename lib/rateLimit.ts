// Simple in-memory per-key rate limiter for the unauthenticated guest
// document generator. Good enough to deter casual abuse on a demo project —
// it resets whenever the server restarts and doesn't share state across
// multiple serverless instances. A production deployment behind real
// traffic would want a shared store instead (e.g. Upstash Redis).

const WINDOW_MS = 60 * 60 * 1000 // 1 hour
const MAX_REQUESTS = 10

const requestLog = new Map<string, { count: number; resetAt: number }>()

export function checkRateLimit(key: string): boolean {
  const now = Date.now()
  const entry = requestLog.get(key)

  if (!entry || now > entry.resetAt) {
    requestLog.set(key, { count: 1, resetAt: now + WINDOW_MS })
    return true
  }

  if (entry.count >= MAX_REQUESTS) {
    return false
  }

  entry.count += 1
  return true
}
