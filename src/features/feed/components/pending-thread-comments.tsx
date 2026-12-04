'use client'

import { useTranslations } from 'next-intl'
import type { ReactNode } from 'react'
import { useAuthGate } from '@/components/organisms/auth-gate'
import { useThread } from './comment-thread'

/**
 * The comments being sent under `parentId` (null: the post) in a post's thread, already with the
 * shape they will have (PO 2026-12-04): the viewer's avatar and handle at the thread's size,
 * "Sending…" for its time and its actions greyed out (`actions`, from the server). When the
 * server's comment comes in the same render, nothing moves. A preview's (a card's) is
 * PendingComments.
 */
export function PendingThreadComments({
  parentId,
  itemClassName,
  actions,
}: {
  parentId: string | null
  itemClassName?: string
  actions: ReactNode
}) {
  const t = useTranslations('comments')
  const { pending } = useThread()
  const { viewerAvatar, viewerName } = useAuthGate()
  const mine = pending.filter((comment) => comment.parentId === parentId)
  if (mine.length === 0) return null

  return mine.map((comment) => (
    <li key={comment.key} aria-busy="true" className={itemClassName}>
      <div className="flex min-h-(--av) items-center gap-2">
        {/* The session's avatar is 20px (a poll's vote): here, the thread's. */}
        <span className="flex size-(--av) shrink-0 items-center justify-center *:size-(--av) *:text-[0.6875rem]">
          {viewerAvatar}
        </span>
        <p className="flex min-w-0 flex-wrap items-center gap-x-1 type-meta text-muted-foreground">
          {/* Cut as the real comment's handle: a long username never widens the page. */}
          <span className="inline-block max-w-full min-w-0 truncate font-bold text-foreground">
            {viewerName ? `@${viewerName}` : t('you')}
          </span>
          <span aria-hidden>•</span>
          <span>{t('sending')}</span>
        </p>
      </div>
      <div className="relative ml-(--av)">
        <p className="mt-1 pb-1 pl-2 type-comment wrap-anywhere whitespace-pre-wrap">
          {comment.body}
        </p>
        {actions}
      </div>
    </li>
  ))
}
