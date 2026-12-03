'use client'

import { useTranslations } from 'next-intl'
import { LoadMorePages } from '@/components/organisms/load-more'
import { loadMoreReplies } from '../actions/load-more-replies.action'

/** "Load more" of a person's replies (specs/backend-adoption BK-03): only the button. */
export function RepliesLoadMore({ userId, cursor }: { userId: string; cursor: string }) {
  return (
    <LoadMorePages
      cursor={cursor}
      load={(next, locale) => loadMoreReplies({ userId, cursor: next, locale })}
      t={useTranslations('feed.replies.more')}
    />
  )
}
