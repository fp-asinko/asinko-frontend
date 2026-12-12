import { Suspense } from 'react'
// By its path: the column's index also brings "Recently viewed", which only the Home has (seo.md).
import { RightColumn } from '@/components/organisms/right-column/right-column'
import { Skeleton } from '@/components/ui/skeleton'
import { SearchAside } from '@/features/search/components/search-aside'
import { parseSearchQuery } from '@/features/search/components/search-page'
import { safeLocale } from '@/i18n/safe-locale'

// The results' right column: groups and people, as Reddit's (specs/search, PO 2026-12-07). It
// waits on its own: the page never waits for it. Its skeleton is about the card's middle height:
// 217 to 575 px with the groups' descriptions (specs/search-groups).
export default async function SearchRight({ params, searchParams }: PageProps<'/[locale]/search'>) {
  const locale = safeLocale((await params).locale)
  const { q, asset } = parseSearchQuery(await searchParams)
  return (
    <RightColumn>
      {q && !asset && (
        <Suspense fallback={<Skeleton className="m-3.5 h-96 rounded-lg" />}>
          <div className="arrive">
            <SearchAside locale={locale} q={q} />
          </div>
        </Suspense>
      )}
    </RightColumn>
  )
}
