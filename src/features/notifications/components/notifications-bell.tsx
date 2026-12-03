'use client'

import { BellIcon } from 'lucide-react'
import dynamic from 'next/dynamic'
import { useRef, useState, type ReactNode } from 'react'
import { navLinkVariants } from '@/components/molecules/nav-link'
import { cn } from '@/lib/utils'

// The panel (a Dialog and the list's code) comes on the first open (seo.md).
const NotificationsSheet = dynamic(
  () => import('./notifications-sheet').then((module) => module.NotificationsSheet),
  { ssr: false },
)

/**
 * A bell (specs/notifications-center NC-01): opens the notifications in a panel from the right, in
 * every size. `bar` is the bottom bar's, with its short label and the whole name for screen
 * readers; `icon` the top bar's. The badge is read after the name.
 */
export function NotificationsBell({
  variant,
  name,
  label = name,
  badge,
}: {
  variant: 'icon' | 'bar'
  /** "Notifications". */
  name: string
  /** What the bottom bar shows ("Notif"). */
  label?: string
  badge?: ReactNode
}) {
  const trigger = useRef<HTMLButtonElement>(null)
  const [open, setOpen] = useState(false)
  const [requested, setRequested] = useState(false)

  return (
    <>
      <button
        ref={trigger}
        type="button"
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={() => {
          setRequested(true)
          setOpen(true)
        }}
        className={cn(navLinkVariants({ variant, active: open }), 'relative')}
      >
        <span aria-hidden className={variant === 'icon' ? undefined : '[&_svg]:size-6'}>
          <BellIcon />
        </span>
        {variant === 'icon' ? (
          <span className="sr-only">{name}</span>
        ) : (
          <>
            <span aria-hidden>{label}</span>
            <span className="sr-only">{name}</span>
          </>
        )}
        {badge}
      </button>
      {requested && (
        <NotificationsSheet open={open} onOpenChange={setOpen} returnFocusTo={trigger} />
      )}
    </>
  )
}
