import { getTranslations } from 'next-intl/server'
import type { ReactNode } from 'react'
import { EmptyState } from '@/components/organisms/empty-state'
import { getViewer } from '@/lib/session'
import { searchContent, toSearchItems } from '../lib/feed-api'
import { FeedItems } from './feed-items'
import { SearchLoadMore } from './search-load-more'

const LIST = 'divide-y border-t'

/**
 * The posts of a search's All tab (specs/search SR-18): the content the search already brought,
 * drawn with the feed's cards. The search feature hands it over raw: features never import each
 * other, the page joins them.
 */
export async function SearchContentItems({
  raw,
  empty,
}: {
  raw: readonly unknown[]
  /** What shows when nothing drawable came (every item unknown or broken). */
  empty: ReactNode
}) {
  const signedIn = (await getViewer()) !== null
  const items = await toSearchItems(raw, signedIn)
  if (!items.length) return empty
  return (
    <ul className={LIST}>
      <FeedItems items={items} />
    </ul>
  )
}

/**
 * The Posts tab, or an asset's related content (SR-18, SR-19): 20 at a time with "Load more".
 * `emptyTitle` is the page's own words for nothing found.
 */
export async function SearchPosts({
  q,
  asset,
  emptyTitle,
}: {
  q?: string
  /** An asset's id. */
  asset?: string
  emptyTitle: string
}) {
  const t = await getTranslations('search.page')
  const signedIn = (await getViewer()) !== null
  const result = await searchContent({ q, asset }, { signedIn })
  if (!result.ok) {
    return <EmptyState size="section" title={t('failed')} description={t('failedHint')} />
  }
  const { items, nextCursor } = result.data
  if (!items.length) {
    return <EmptyState size="section" title={emptyTitle} description={t('tryOther')} />
  }
  return (
    <>
      <ul className={LIST}>
        <FeedItems items={items} />
      </ul>
      {nextCursor && <SearchLoadMore q={q} asset={asset} cursor={nextCursor} />}
    </>
  )
}
