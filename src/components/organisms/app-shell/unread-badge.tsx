'use client'

import { useTranslations } from 'next-intl'
import { useEffect, useSyncExternalStore } from 'react'
import { usePathname } from '@/i18n/navigation'
import {
  getUnread,
  refreshUnread,
  seedUnread,
  subscribeUnread,
} from '@/lib/notifications/unread-store'

/**
 * The number on a bell (specs/notifications-center NC-02, NC-03): the server's first, then asked
 * again when the page changes or the person comes back to the tab. Nothing with none unread. It is
 * read after the link's name: "Notifications, 3 unread".
 */
export function UnreadBadge({ initial }: { initial: number }) {
  const pathname = usePathname()
  const count = useSyncExternalStore(
    subscribeUnread,
    () => getUnread() ?? initial,
    () => initial,
  )

  // Also when the layout is rendered again with another number.
  useEffect(() => seedUnread(initial), [initial])
  useEffect(() => void refreshUnread(), [pathname])
  useEffect(() => {
    const back = () => void (document.hidden || refreshUnread())
    document.addEventListener('visibilitychange', back)
    return () => document.removeEventListener('visibilitychange', back)
  }, [])

  return <UnreadBadgeView count={count} />
}

/**
 * The number alone, for any icon (the bell's and the messages', specs/direct-messages DM-02):
 * nothing at 0, "9+" from 10, read after the control's name ("Messages, 3 unread").
 */
export function UnreadBadgeView({ count }: { count: number }) {
  const t = useTranslations('common.nav')
  if (count <= 0) return null
  return (
    <>
      <span
        aria-hidden
        className="absolute top-0.5 left-1/2 ml-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-primary px-1 text-[0.625rem] leading-none font-bold text-primary-foreground tabular-nums"
      >
        {count > 9 ? '9+' : count}
      </span>
      <span className="sr-only">{`, ${t('unread', { count })}`}</span>
    </>
  )
}
