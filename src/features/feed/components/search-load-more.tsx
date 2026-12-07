'use client'

import { useTranslations } from 'next-intl'
import { LoadMorePages } from '@/components/organisms/load-more'
import { loadMoreSearch } from '../actions/load-more-search.action'

/** "Load more" of a search's posts (specs/search SR-18, SR-19), as the feed's, by hand. */
export function SearchLoadMore({
  q,
  asset,
  cursor,
}: {
  q?: string
  asset?: string
  cursor: string
}) {
  return (
    <LoadMorePages
      cursor={cursor}
      load={(next, locale) => loadMoreSearch({ q, asset, cursor: next, locale })}
      t={useTranslations('feed.loadMore')}
      className="stagger"
    />
  )
}
