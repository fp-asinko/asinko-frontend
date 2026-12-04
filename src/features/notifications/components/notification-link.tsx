'use client'

import { useState, type MouseEvent, type ReactNode } from 'react'
import { Link } from '@/i18n/navigation'
import { setOpened, wasOpened } from '@/lib/notifications/unread-store'
import { markRead } from '../actions/mark-read.action'
import { useReadScope } from './read-scope'

const ROW =
  'group flex min-h-11 w-full gap-3 px-4 py-3 text-left transition-colors duration-150 outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:ring-inset data-unread:bg-surface data-unread:hover:bg-muted'

/**
 * A notification's row (NC-07, NC-12, NC-13): a plain link, which also marks it as read without
 * waiting. If that fails it goes back to unread; the navigation never notices. Without a place to
 * go (a poll), a button that only marks it. The row itself comes rendered from the server.
 */
export function NotificationLink({
  id,
  href,
  read,
  createdAt,
  unreadLabel,
  children,
}: {
  id: string
  href: string | null
  read: boolean
  createdAt: string
  /** Read before the rest when it is unread. */
  unreadLabel: string
  children: ReactNode
}) {
  const { readUpTo, onLeave } = useReadScope()
  const [opened, setOpenedHere] = useState(() => wasOpened(id))
  const unread = !read && !opened && !(readUpTo !== null && createdAt <= readUpTo)

  function show(isOpened: boolean) {
    setOpened(id, isOpened)
    setOpenedHere(isOpened)
  }

  async function open() {
    if (!unread) return
    show(true)
    const saved = await markRead(id).then(
      (result) => result.ok,
      () => false,
    )
    if (!saved) show(false)
  }

  const row = {
    'data-unread': unread ? '' : undefined,
    className: ROW,
    onClick: (event: MouseEvent) => {
      void open()
      // Ctrl/Cmd-click opens it in another tab: the panel stays.
      const newTab = event.ctrlKey || event.metaKey || event.shiftKey
      if (href !== null && !newTab) onLeave?.()
    },
    children: (
      <>
        {unread && <span className="sr-only">{unreadLabel}</span>} {children}
      </>
    ),
  }
  if (href !== null) return <Link href={href} {...row} />
  if (read) return <div className="flex min-h-11 gap-3 px-4 py-3">{children}</div>
  return <button type="button" {...row} />
}
