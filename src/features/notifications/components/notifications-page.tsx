import { BellIcon, CheckCheckIcon, SettingsIcon } from 'lucide-react'
import type { Metadata } from 'next'
import { getTranslations } from 'next-intl/server'
import { Suspense } from 'react'
import { ComingSoon } from '@/components/molecules/coming-soon'
// By its path: the shell's index would bring it all along (seo.md).
import { PageColumns } from '@/components/organisms/app-shell/page-columns'
import { EmptyState } from '@/components/organisms/empty-state'
import { Skeleton } from '@/components/ui/skeleton'
import { Link, redirect } from '@/i18n/navigation'
import type { Locale } from '@/i18n/routing'
import { getOrThrow } from '@/lib/api'
import { getAccountState } from '@/lib/session'
import { cn } from '@/lib/utils'
import { getNotifications, getUnreadCount } from '../lib/notifications-api'
import type { NotificationFilter } from '../notifications.types'
import { MarkAllButton } from './mark-all-button'
import { NotificationRows } from './notification-rows'
import { NotificationsLoadMore } from './notifications-load-more'
import { ReadScope } from './read-scope'

export async function notificationsMetadata(): Promise<Metadata> {
  const t = await getTranslations('notifications')
  return { title: t('title'), robots: { index: false, follow: false } }
}

/**
 * The viewer's notifications (specs/notifications-center NC-05). Without a session, to log in and
 * back here (NC-11); without a username, to choose it. Only then the page: the list streams in.
 */
export async function NotificationsPage({
  locale,
  filter,
}: {
  locale: Locale
  filter: NotificationFilter
}) {
  const state = await getAccountState()
  if (state !== 'ready') {
    redirect({
      href: {
        pathname: state === 'guest' ? '/login' : '/welcome',
        query: { next: `/${locale}/notifications` },
      },
      locale,
    })
  }
  const t = await getTranslations('notifications')

  return (
    <PageColumns>
      <ReadScope>
        <div className="flex items-center justify-between gap-3 px-4 pt-4 sm:pt-0">
          <h1 className="type-page-title">{t('title')}</h1>
          {/* The preferences, in a later sprint (MVP-212, NC-16). */}
          <ComingSoon
            label={t('preferences')}
            placement="below-end"
            className="inline-flex size-10 items-center justify-center rounded-full text-muted-foreground hover:bg-surface"
          >
            <SettingsIcon aria-hidden className="size-5" />
          </ComingSoon>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3">
          <nav aria-label={t('filter.label')} className="flex gap-2">
            {(['all', 'unread'] as const).map((each) => (
              <Link
                key={each}
                href={each === 'all' ? '/notifications' : '/notifications?filter=unread'}
                aria-current={filter === each ? 'page' : undefined}
                className={cn(
                  'inline-flex h-7.5 tap items-center rounded-full border px-3.5 type-meta font-semibold outline-none focus-visible:ring-3 focus-visible:ring-ring/50',
                  filter === each
                    ? 'border-primary bg-primary text-primary-foreground'
                    : 'border-border-strong bg-background text-muted-foreground hover:border-foreground/40 hover:text-foreground',
                )}
              >
                {t(`filter.${each}`)}
              </Link>
            ))}
          </nav>
          <Suspense fallback={null}>
            <MarkAll />
          </Suspense>
        </div>
        <Suspense key={filter} fallback={<RowsSkeleton />}>
          <NotificationList filter={filter} />
        </Suspense>
      </ReadScope>
    </PageColumns>
  )
}

/** Only with something to mark; offered too when the number could not be asked. */
async function MarkAll() {
  const unread = await getUnreadCount()
  return unread.ok && unread.data === 0 ? null : <MarkAllButton />
}

async function NotificationList({ filter }: { filter: NotificationFilter }) {
  const t = await getTranslations('notifications.empty')
  const { items, nextCursor } = getOrThrow(await getNotifications(filter))
  // A page whose every item was of an unknown type is not the end (NC-08).
  if (items.length === 0 && nextCursor === null) {
    return filter === 'unread' ? (
      <EmptyState icon={<CheckCheckIcon />} title={t('unread')} description={t('unreadBody')} />
    ) : (
      <EmptyState icon={<BellIcon />} title={t('all')} description={t('allBody')} />
    )
  }
  return (
    <div className="arrive border-t">
      <ul className="stagger divide-y">
        <NotificationRows items={items} />
      </ul>
      {nextCursor !== null && <NotificationsLoadMore filter={filter} cursor={nextCursor} />}
    </div>
  )
}

function RowsSkeleton() {
  return (
    <div aria-hidden className="divide-y border-t">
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
