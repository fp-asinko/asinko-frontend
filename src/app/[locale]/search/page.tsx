import type { Metadata } from 'next'
// By their paths, not the features' index: the index also brings what other pages use (seo.md).
import { SearchContentItems, SearchPosts } from '@/features/feed/components/search-content'
import { AssetResults } from '@/features/search/components/asset-results'
import {
  checkSearchSegment,
  parseSearchQuery,
  SearchPage,
  searchMetadata,
} from '@/features/search/components/search-page'
import { safeLocale } from '@/i18n/safe-locale'

// The search's results (specs/search SR-17): /en/search, /es/buscar, /pt/busca; another locale's
// word redirects (Q7). Outside (main) and without loading.tsx: a real 308.
export async function generateMetadata({
  params,
  searchParams,
}: PageProps<'/[locale]/search'>): Promise<Metadata> {
  const { locale } = await params
  return searchMetadata(safeLocale(locale), await searchParams)
}

export default async function SearchRoute({ params, searchParams }: PageProps<'/[locale]/search'>) {
  const locale = safeLocale((await params).locale)
  const raw = await searchParams
  checkSearchSegment('search', locale, raw)
  const query = parseSearchQuery(raw)
  // The page joins both features: the search's entities and the feed's cards (design § 1).
  return (
    <SearchPage
      locale={locale}
      query={query}
      posts={{
        all: (content, empty) => <SearchContentItems raw={content} empty={empty} />,
        list: (args) => <SearchPosts {...args} />,
      }}
      asset={
        query.asset && (
          <AssetResults
            locale={locale}
            symbol={query.asset}
            exchange={query.exchange}
            content={(id, emptyTitle) => <SearchPosts asset={id} emptyTitle={emptyTitle} />}
          />
        )
      }
    />
  )
}
