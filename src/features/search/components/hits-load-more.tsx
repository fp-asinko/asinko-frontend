'use client'

import { useTranslations } from 'next-intl'
import { LoadMorePages } from '@/components/organisms/load-more'
import { loadMoreHits } from '../actions/load-more-hits.action'

/** "Load more" of the assets, groups and people tabs (specs/search SR-18). */
export function HitsLoadMore({
  tab,
  q,
  cursor,
}: {
  tab: 'assets' | 'groups' | 'users'
  q: string
  cursor: string
}) {
  return (
    <LoadMorePages
      cursor={cursor}
      load={(next, locale) => loadMoreHits({ tab, q, cursor: next, locale })}
      t={useTranslations('search.page.loadMore')}
      className="divide-y-0 border-t-0"
    />
  )
}
