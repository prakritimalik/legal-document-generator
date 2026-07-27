import Link from 'next/link'
import { LucideIcon } from 'lucide-react'
import { buttonStyles } from './ui'

export function EmptyState({
  icon: Icon,
  title,
  description,
  actionHref,
  actionLabel,
}: {
  icon: LucideIcon
  title: string
  description: string
  actionHref?: string
  actionLabel?: string
}) {
  return (
    <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-200 dark:border-gray-800 p-16 text-center">
      <div className="flex justify-center mb-5">
        <Icon className="w-14 h-14 text-teal-200 dark:text-teal-900" strokeWidth={1.5} />
      </div>
      <h3 className="text-lg font-semibold text-gray-800 dark:text-gray-100 mb-1">{title}</h3>
      <p className="text-gray-500 dark:text-gray-400 text-sm mb-6 max-w-xs mx-auto">
        {description}
      </p>
      {actionHref && actionLabel && (
        <Link href={actionHref} className={buttonStyles('primary')}>
          {actionLabel}
        </Link>
      )}
    </div>
  )
}
