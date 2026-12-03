'use client'

import { useTranslations } from 'next-intl'
import { LoadMorePages } from '@/components/organisms/load-more'
import { loadMoreFeed } from '../actions/load-more-feed.action'
import type { FeedParams } from '../schemas/feed-params.schema'
import { Impressions } from './impression-tracker'

/**
 * Infinite scroll of the feed (H-16), each page with its own requestId for its impressions
 * (specs/explore-v1 EX-07).
 */
export function LoadMore({ params, cursor }: { params: FeedParams; cursor: string }) {
  return (
    <LoadMorePages
      auto
      cursor={cursor}
      load={(next, locale) => loadMoreFeed({ ...params, cursor: next, locale })}
      t={useTranslations('feed.loadMore')}
      className="stagger"
      wrapPage={(list, page) => <Impressions requestId={page.requestId}>{list}</Impressions>}
    />
  )
}
