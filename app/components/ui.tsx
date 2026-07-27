// Small shared UI primitives used across every page — keeps buttons, cards,
// badges, and alerts visually consistent without duplicating Tailwind
// class strings in every file.

import { AlertCircle, CheckCircle2, Info } from 'lucide-react'

// ---------------------------------------------------------------------------
// Button styles
// ---------------------------------------------------------------------------
// Exposed as a className builder (not just a <button>) so both real buttons
// and <Link> elements (e.g. "Get Started") can share one visual language.
type ButtonVariant = 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger'
type ButtonSize = 'sm' | 'md'

const base =
  'inline-flex items-center justify-center gap-2 font-medium rounded-lg transition-colors disabled:cursor-not-allowed disabled:opacity-60'

const variants: Record<ButtonVariant, string> = {
  primary:
    'bg-teal-600 hover:bg-teal-500 disabled:hover:bg-teal-600 text-white shadow-sm shadow-teal-600/20',
  secondary:
    'bg-gray-100 hover:bg-gray-200 text-gray-900 dark:bg-gray-800 dark:hover:bg-gray-700 dark:text-gray-100',
  outline:
    'border border-gray-300 hover:bg-gray-50 text-gray-700 dark:border-gray-700 dark:hover:bg-gray-800 dark:text-gray-200',
  ghost:
    'text-gray-500 hover:text-gray-900 hover:bg-gray-100 dark:text-gray-400 dark:hover:text-white dark:hover:bg-gray-800',
  danger:
    'bg-red-600 hover:bg-red-500 disabled:hover:bg-red-600 text-white shadow-sm shadow-red-600/20',
}

const sizes: Record<ButtonSize, string> = {
  sm: 'text-sm px-3 py-1.5',
  md: 'text-sm px-5 py-2.5',
}

export function buttonStyles(variant: ButtonVariant = 'primary', size: ButtonSize = 'md') {
  return `${base} ${variants[variant]} ${sizes[size]}`
}

export function Button({
  variant = 'primary',
  size = 'md',
  className = '',
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: ButtonVariant
  size?: ButtonSize
}) {
  return <button className={`${buttonStyles(variant, size)} ${className}`} {...props} />
}

// ---------------------------------------------------------------------------
// Card
// ---------------------------------------------------------------------------
export function Card({
  className = '',
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={`bg-white dark:bg-gray-900 rounded-2xl border border-gray-200 dark:border-gray-800 ${className}`}
      {...props}
    />
  )
}

// ---------------------------------------------------------------------------
// Badge
// ---------------------------------------------------------------------------
export function Badge({
  className = '',
  ...props
}: React.HTMLAttributes<HTMLSpanElement>) {
  return (
    <span
      className={`inline-block text-xs font-medium text-teal-700 bg-teal-50 dark:text-teal-300 dark:bg-teal-500/10 px-2 py-1 rounded-md ${className}`}
      {...props}
    />
  )
}

// ---------------------------------------------------------------------------
// Alert — success / error / info banner with icon
// ---------------------------------------------------------------------------
type AlertVariant = 'success' | 'error' | 'info'

const alertStyles: Record<AlertVariant, { wrap: string; icon: JSX.Element }> = {
  success: {
    wrap: 'bg-green-50 border-green-200 text-green-800 dark:bg-green-500/10 dark:border-green-500/20 dark:text-green-300',
    icon: <CheckCircle2 className="w-5 h-5 text-green-600 dark:text-green-400 shrink-0" />,
  },
  error: {
    wrap: 'bg-red-50 border-red-200 text-red-700 dark:bg-red-500/10 dark:border-red-500/20 dark:text-red-300',
    icon: <AlertCircle className="w-5 h-5 text-red-600 dark:text-red-400 shrink-0" />,
  },
  info: {
    wrap: 'bg-blue-50 border-blue-200 text-blue-700 dark:bg-blue-500/10 dark:border-blue-500/20 dark:text-blue-300',
    icon: <Info className="w-5 h-5 text-blue-600 dark:text-blue-400 shrink-0" />,
  },
}

export function Alert({
  variant,
  children,
  action,
}: {
  variant: AlertVariant
  children: React.ReactNode
  action?: React.ReactNode
}) {
  const styles = alertStyles[variant]
  return (
    <div className={`flex items-center gap-3 p-4 border rounded-lg text-sm ${styles.wrap}`}>
      {styles.icon}
      <div className="flex-1">{children}</div>
      {action}
    </div>
  )
}
