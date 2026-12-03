'use client'

import { BellIcon, CheckCheckIcon, CloudOffIcon } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { useEffect, useState, useTransition } from 'react'
import { LoadMorePages, type MorePage } from '@/components/organisms/load-more'
import { EmptyState } from '@/components/organisms/empty-state'
import { Skeleton } from '@/components/ui/skeleton'
import type { ActionResult } from '@/lib/result'
import { cn } from '@/lib/utils'
import { loadNotifications } from '../actions/load-notifications.action'
import type { NotificationFilter, NotificationPage } from '../notifications.types'
import { MarkAllButton } from './mark-all-button'
import { NotificationRows } from './notification-rows'
import { ReadScope } from './read-scope'

const FILTERS: readonly NotificationFilter[] = ['all', 'unread']

/**
 * What the panel shows (NC-05 to NC-10, NC-14): the filter, "Mark all as read" and the list, its
 * first page asked when the panel opens and the next ones at its end. Opening one closes the panel.
 */
export function NotificationsPanel({ onLeave }: { onLeave: () => void }) {
  const t = useTranslations('notifications')
  const [filter, setFilter] = useState<NotificationFilter>('all')
  const [attempt, setAttempt] = useState(0)

  return (
    <ReadScope key={filter} onLeave={onLeave}>
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b px-4 pb-3">
        <div role="group" aria-label={t('filter.label')} className="flex gap-2">
          {FILTERS.map((each) => (
            <button
              key={each}
              type="button"
              aria-pressed={filter === each}
              onClick={() => setFilter(each)}
              className={cn(
                'inline-flex h-7.5 tap items-center rounded-full border px-3.5 type-meta font-semibold outline-none focus-visible:ring-3 focus-visible:ring-ring/50',
                filter === each
                  ? 'border-primary bg-primary text-primary-foreground'
                  : 'border-border-strong bg-background text-muted-foreground hover:border-foreground/40 hover:text-foreground',
              )}
            >
              {t(`filter.${each}`)}
            </button>
          ))}
        </div>
        <MarkAllButton />
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain pb-[env(safe-area-inset-bottom)]">
        <NotificationList
          key={`${filter}:${attempt}`}
          filter={filter}
          onRetry={() => setAttempt((n) => n + 1)}
        />
      </div>
    </ReadScope>
  )
}

/** A filter's list, asked when it shows. Another filter or a retry is a new one. */
function NotificationList({
  filter,
  onRetry,
}: {
  filter: NotificationFilter
  onRetry: () => void
}) {
  const t = useTranslations('notifications')
  const tMore = useTranslations('notifications.more')
  const [page, setPage] = useState<NotificationPage | 'failed' | null>(null)
  const [, startTransition] = useTransition()

  useEffect(() => {
    let current = true
    startTransition(async () => {
      const result = await loadNotifications({ filter }).catch(() => null)
      if (current) startTransition(() => setPage(result?.ok ? result.data : 'failed'))
    })
    return () => {
      current = false
    }
  }, [filter])

  if (page === null) return <RowsSkeleton />
  if (page === 'failed') {
    return (
      <EmptyState
        icon={<CloudOffIcon />}
        title={t('failed')}
        action={
          <button
            type="button"
            onClick={onRetry}
            className="inline-flex h-9 tap items-center rounded-full bg-muted px-4 type-action outline-none hover:bg-muted-hover focus-visible:ring-3 focus-visible:ring-ring/50"
          >
            {t('retry')}
          </button>
        }
      />
    )
  }
  if (page.items.length === 0 && page.nextCursor === null) {
    return filter === 'unread' ? (
      <EmptyState
        icon={<CheckCheckIcon />}
        title={t('empty.unread')}
        description={t('empty.unreadBody')}
      />
    ) : (
      <EmptyState icon={<BellIcon />} title={t('empty.all')} description={t('empty.allBody')} />
    )
  }
  return (
    <div className="arrive">
      <ul className="stagger divide-y">
        <NotificationRows items={page.items} />
      </ul>
      {/* A page whose every item was of an unknown type is not the end (NC-08). */}
      {page.nextCursor !== null && (
        <LoadMorePages
          auto
          cursor={page.nextCursor}
          load={(cursor) => more(filter, cursor)}
          t={tMore}
          className="stagger"
        />
      )}
    </div>
  )
}

/** The next page, as "Load more" takes it: drawn here. */
async function more(filter: NotificationFilter, cursor: string): Promise<ActionResult<MorePage>> {
  const result = await loadNotifications({ filter, cursor })
  if (!result.ok) return result
  const { items, nextCursor } = result.data
  return {
    ok: true,
    data: { items: <NotificationRows items={items} />, count: items.length, nextCursor },
  }
}

function RowsSkeleton() {
  return (
    <div aria-hidden className="divide-y">
      {[0, 1, 2, 3, 4].map((row) => (
        <div key={row} className="flex gap-3 px-4 py-3">
          <Skeleton className="size-9 rounded-full" />
          <div className="flex flex-1 flex-col gap-1.5 py-0.5">
            <Skeleton className="h-4 w-3/4" />
            <Skeleton className="h-3 w-20" />
          </div>
        </div>
      ))}
    </div>
  )
}
