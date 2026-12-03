'use client'

import { useTranslations } from 'next-intl'
import { useState } from 'react'
import { getUnread, setUnread } from '@/lib/notifications/unread-store'
import { markAllRead } from '../actions/mark-all-read.action'
import { useReadScope } from './read-scope'

/**
 * "Mark all as read" (NC-14): the rows and the bells change at once, and go back if it fails, which
 * it says. Once done there is nothing left to mark: it goes away, and its place says so.
 */
export function MarkAllButton() {
  const t = useTranslations('notifications.markAll')
  const { readUpTo, setReadUpTo } = useReadScope()
  const [failed, setFailed] = useState(false)

  async function mark() {
    const before = getUnread()
    setFailed(false)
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
      <p role="status" className="sr-only">
        {readUpTo !== null && t('done')}
      </p>
      {failed && (
        <p role="alert" className="type-meta text-destructive">
          {t('error')}
        </p>
      )}
      {readUpTo === null && (
        <button
          type="button"
          onClick={() => void mark()}
          className="inline-flex h-9 tap items-center rounded-full bg-muted px-3.5 type-action text-muted-foreground outline-none hover:bg-muted-hover hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          {t('button')}
        </button>
      )}
    </>
  )
}
