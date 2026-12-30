import type { Metadata } from 'next'
import { PageColumns, PageHero } from '@/components/organisms/app-shell'
import { ThesisDisclaimer } from '@/components/organisms/thesis-ticket'
import {
  AssetWithoutCommunity,
  communityMetadata,
  CommunityTop,
  resolveAssetRoute,
} from '@/features/communities'
import { ComposeScope } from '@/features/composer'
// By its path, not the feature's index: the index also brings the post page's client parts (seo.md).
import { CommunityFeed } from '@/features/feed/components/community-feed'
// By its path: it travels only on the group and asset pages (specs/sidebar-sections SS-13).
import { RecordPlace } from '@/features/interests/components/record-place'
import { getViewer } from '@/lib/session'

// An asset's page: /asset/{SYMBOL} in every locale (specs/community-pages CP-01, CP-09). Outside
// (main) and without loading.tsx, as /hub: real 308 redirects and 404s.
export async function generateMetadata({
  params,
}: PageProps<'/[locale]/asset/[symbol]'>): Promise<Metadata> {
  const { locale, symbol } = await params
  return communityMetadata('asset', decodeURIComponent(symbol), locale)
}

export default async function AssetPage({
  params,
  searchParams,
}: PageProps<'/[locale]/asset/[symbol]'>) {
  const { locale, symbol } = await params
  const route = await resolveAssetRoute(decodeURIComponent(symbol), locale)
  // An asset of the catalog without its community yet (specs/backend-answer-1013 BA-09).
  if (route.kind === 'asset') {
    return (
      <PageColumns>
        <AssetWithoutCommunity asset={route.asset} />
      </PageColumns>
    )
  }
  const { page, path } = route
  const viewer = await getViewer()
  return (
    <>
      {/* The banner and the header over both columns from lg, as a group's (specs/community-widgets
          CW-01, PO 2026-10-26); the feed and the right column under them. */}
      {/* "Recent" in the left column, with a session (specs/sidebar-sections SS-02, SS-05). */}
      {viewer && (
        <RecordPlace
          kind="asset"
          handle={page.handle}
          slug={page.slug}
          name={page.subtitle ?? page.name}
          avatarUrl={page.avatarUrl}
          owner={viewer.id}
        />
      )}
      <PageHero>
        <CommunityTop page={page} />
      </PageHero>
      <PageColumns>
        {/* Under the header: its theses are their authors' opinions (specs/launch-0104 LA-16, Q6). */}
        <ThesisDisclaimer scope="asset" className="px-4 pt-3 md:px-0" />
        <ComposeScope
          id={page.id}
          slug={page.slug}
          handle={page.handle}
          name={page.subtitle ?? page.handle}
        />
        <CommunityFeed
          slug={page.slug}
          handle={page.handle}
          pagePath={path}
          searchParams={searchParams}
        />
      </PageColumns>
    </>
  )
}
