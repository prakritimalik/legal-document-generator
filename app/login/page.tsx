'use client'
// The 'use client' directive tells Next.js this component runs in the browser.
// We need it here because we use React state (useState) and browser events (onClick).
// Server Components (without this directive) can't use hooks or event handlers.

import { useState } from 'react'
import { signIn } from 'next-auth/react'
// signIn() is NextAuth's client-side function for triggering a login.
// It handles sending the credentials to the NextAuth handler for us.

import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { Eye, EyeOff, FileText, Loader2 } from 'lucide-react'
import { Alert, Button, Card } from '@/app/components/ui'

export default function LoginPage() {
  // --- State ---
  // useState() creates a piece of React state. Each call returns:
  //   [currentValue, setterFunction]
  // When the setter is called, React re-renders the component with the new value.
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState('')       // holds an error message to show the user
  const [loading, setLoading] = useState(false) // true while the login request is in flight

  const router = useRouter() // lets us navigate programmatically (e.g. redirect after login)

  // handleSubmit() runs when the form is submitted
  async function handleSubmit(e: React.FormEvent) {
    // Prevent the browser's default form submission (which would do a full page reload)
    e.preventDefault()

    setError('')    // clear any previous error
    setLoading(true) // show the loading state on the button

    try {
      // signIn() sends the credentials to /api/auth/[...nextauth] for us.
      // redirect: false means "don't redirect the browser automatically — give me the result"
      // so we can decide what to do next in code.
      const result = await signIn('credentials', {
        email,
        password,
        redirect: false,
      })

      if (result?.error) {
        // NextAuth returns an error string if authorize() returned null
        setError('Invalid email or password. Please try again.')
        setLoading(false)
        return
      }

      // Login succeeded — go to the dashboard
      router.push('/dashboard')
    } catch (err) {
      console.error('[login] Unexpected error:', err)
      setError('Something went wrong. Please try again.')
      setLoading(false)
    }
  }

  return (
    // Full-screen centered layout using Tailwind flexbox utilities.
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
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white mb-1">Welcome back</h1>
          <p className="text-sm text-gray-500 dark:text-gray-400 mb-6">Sign in to your account</p>

          {/* Error banner — only shown when error state is not empty */}
          {error && (
            <div className="mb-4">
              <Alert variant="error">{error}</Alert>
            </div>
          )}

          {/* Login form */}
          <form onSubmit={handleSubmit} className="space-y-4">

            {/* Email field */}
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Email
              </label>
              <input
                type="email"
                required
                value={email}
                // onChange fires on every keystroke — we update state so React knows the new value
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
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full px-3 py-2 pr-10 border border-gray-300 dark:border-gray-700 dark:bg-gray-800 dark:text-white rounded-lg text-sm
                             focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-transparent"
                  placeholder="••••••••"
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

            {/* Submit button — disabled while loading so the user can't double-submit */}
            <Button type="submit" disabled={loading} className="w-full">
              {loading && <Loader2 size={16} className="animate-spin" />}
              {loading ? 'Signing in…' : 'Sign in'}
            </Button>
          </form>

          {/* Link to signup page */}
          <p className="mt-6 text-center text-sm text-gray-500 dark:text-gray-400">
            Don&apos;t have an account?{' '}
            <Link href="/signup" className="text-teal-600 dark:text-teal-400 hover:underline font-medium">
              Create one
            </Link>
          </p>
        </Card>
      </div>
    </div>
  )
}
