'use client'

import { useTranslations } from 'next-intl'
import { LoadMorePages } from '@/components/organisms/load-more'
import { loadMoreNotifications } from '../actions/load-more-notifications.action'
import type { NotificationFilter } from '../notifications.types'

/** The next notifications, by itself at the end of the list, with its button (NC-05). */
export function NotificationsLoadMore({
  filter,
  cursor,
}: {
  filter: NotificationFilter
  cursor: string
}) {
  return (
    <LoadMorePages
      auto
      cursor={cursor}
      load={(next, locale) => loadMoreNotifications({ filter, cursor: next, locale })}
      t={useTranslations('notifications.more')}
      className="stagger"
    />
  )
}
