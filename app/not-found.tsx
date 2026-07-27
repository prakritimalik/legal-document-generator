import Link from 'next/link'
import { FileQuestion } from 'lucide-react'
import { buttonStyles } from '@/app/components/ui'

export default function NotFound() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-950 px-4">
      <div className="text-center max-w-sm">
        <div className="flex justify-center mb-5">
          <FileQuestion className="w-16 h-16 text-teal-200 dark:text-teal-900" strokeWidth={1.5} />
        </div>
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">Page not found</h1>
        <p className="text-gray-500 dark:text-gray-400 text-sm mb-6">
          The page you&apos;re looking for doesn&apos;t exist or may have been moved.
        </p>
        <Link href="/" className={buttonStyles('primary')}>
          Back to Home
        </Link>
      </div>
    </div>
  )
}
