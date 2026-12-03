'use client'

import { useTranslations } from 'next-intl'
import { LoadMorePages } from '@/components/organisms/load-more'
import { loadMoreTheses } from '../actions/load-more-theses.action'

/**
 * "Load more" of a person's theses (specs/profile-track-record PT-05): only the button. The feed's
 * own has infinite scroll and impressions.
 */
export function ThesesLoadMore({ userId, cursor }: { userId: string; cursor: string }) {
  return (
    <LoadMorePages
      cursor={cursor}
      load={(next, locale) => loadMoreTheses({ userId, cursor: next, locale })}
      t={useTranslations('communities.theses.more')}
    />
  )
}
