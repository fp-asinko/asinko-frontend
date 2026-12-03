'use client'

import { useTranslations } from 'next-intl'
import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { getUnread, setUnread, subscribeUnread } from '@/lib/notifications/unread-store'
import { markAllRead } from '../actions/mark-all-read.action'
import { useReadScope } from './read-scope'

/**
 * "Mark all as read" (NC-14): the rows and the bells change at once, and go back if it fails, which
 * it says. Once done there is nothing left to mark: it goes away, and its place says so
 * and takes the focus; failed, the button takes it back (WCAG 2.4.3).
 */
export function MarkAllButton() {
  const t = useTranslations('notifications.markAll')
  const { readUpTo, setReadUpTo } = useReadScope()
  const [failed, setFailed] = useState(false)
  // Nothing to mark: no button (the bells' number; unknown, it is offered).
  const unread = useSyncExternalStore(subscribeUnread, getUnread, () => null)
  const place = useRef<HTMLParagraphElement>(null)
  const button = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    if (failed && document.activeElement === place.current) button.current?.focus()
  }, [failed])

  async function mark() {
    const before = getUnread()
    setFailed(false)
    place.current?.focus()
    setReadUpTo(new Date().toISOString())
    setUnread(0)
    const saved = await markAllRead().then(
      (result) => result.ok,
      () => false,
    )
    if (saved) return
    setReadUpTo(null)
    if (before !== null) setUnread(before)
    setFailed(true)
  }

  return (
    <>
      <p ref={place} tabIndex={-1} role="status" className="sr-only">
        {readUpTo !== null && t('done')}
      </p>
      {failed && (
        <p role="alert" className="order-last basis-full type-meta text-destructive">
          {t('error')}
        </p>
      )}
      {readUpTo === null && unread !== 0 && (
        <button
          ref={button}
          type="button"
          onClick={() => void mark()}
          className="inline-flex h-7.5 shrink-0 tap items-center rounded-full bg-muted px-3 type-meta font-semibold whitespace-nowrap text-muted-foreground outline-none hover:bg-muted-hover hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          {t('button')}
        </button>
      )}
    </>
  )
}
