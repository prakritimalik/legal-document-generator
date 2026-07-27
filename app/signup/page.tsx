'use client'
// 'use client' is required because we use useState and form event handlers.

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { Eye, EyeOff, FileText, Loader2 } from 'lucide-react'
import { Alert, Button, Card } from '@/app/components/ui'

export default function SignupPage() {
  // --- State for each form field ---
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const router = useRouter()

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault() // stop browser from reloading the page

    setError('')
    setLoading(true)

    try {
      // POST to our signup API route with the form data as JSON
      const res = await fetch('/api/auth/signup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        // JSON.stringify() converts the JS object into the JSON string the server expects
        body: JSON.stringify({ name, email, password }),
      })

      // res.json() parses the JSON response body the server sent back
      const data = await res.json()

      if (!res.ok) {
        // The server returned a 4xx or 5xx status — show the error message
        setError(data.error || 'Something went wrong.')
        setLoading(false)
        return
      }

      // Account created successfully — redirect to login so the user can sign in
      router.push('/login')
    } catch (err) {
      console.error('[signup] Unexpected error:', err)
      setError('Something went wrong. Please try again.')
      setLoading(false)
    }
  }

  return (
    // This card reads visually like a modal (centered box on a plain
    // background), so clicking the background outside it navigates back
    // home — same expectation as clicking outside a dismissible modal.
    <div
      className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-950 px-4"
      onClick={() => router.push('/')}
    >
      <div className="w-full max-w-md" onClick={(e) => e.stopPropagation()}>
        <Link
          href="/"
          className="flex items-center justify-center gap-2 text-lg font-bold text-teal-700 dark:text-teal-400 mb-6"
        >
          <FileText size={20} strokeWidth={2.5} />
          LegalDocs
        </Link>

        <Card className="shadow-sm p-8">
          {/* Header */}
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white mb-1">Create an account</h1>
          <p className="text-sm text-gray-500 dark:text-gray-400 mb-6">Start generating documents for free</p>

          {/* Error banner */}
          {error && (
            <div className="mb-4">
              <Alert variant="error">{error}</Alert>
            </div>
          )}

          {/* Signup form */}
          <form onSubmit={handleSubmit} className="space-y-4">

            {/* Name field */}
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Full name
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-700 dark:bg-gray-800 dark:text-white rounded-lg text-sm
                           focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-transparent"
                placeholder="Jane Doe"
              />
            </div>

            {/* Email field */}
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Email
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-700 dark:bg-gray-800 dark:text-white rounded-lg text-sm
                           focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-transparent"
                placeholder="you@example.com"
              />
            </div>

            {/* Password field */}
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Password
              </label>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full px-3 py-2 pr-10 border border-gray-300 dark:border-gray-700 dark:bg-gray-800 dark:text-white rounded-lg text-sm
                             focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-transparent"
                  placeholder="At least 6 characters"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-200"
                >
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            {/* Submit button */}
            <Button type="submit" disabled={loading} className="w-full">
              {loading && <Loader2 size={16} className="animate-spin" />}
              {loading ? 'Creating account…' : 'Create account'}
            </Button>
          </form>

          {/* Link to login page */}
          <p className="mt-6 text-center text-sm text-gray-500 dark:text-gray-400">
            Already have an account?{' '}
            <Link href="/login" className="text-teal-600 dark:text-teal-400 hover:underline font-medium">
              Sign in
            </Link>
          </p>
        </Card>
      </div>
    </div>
  )
}
