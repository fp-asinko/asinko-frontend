import type { Metadata } from 'next'
import { useTranslations } from 'next-intl'
import { getTranslations } from 'next-intl/server'
import { Suspense, type ReactNode } from 'react'
import { EmptyState } from '@/components/organisms/empty-state'
import { Skeleton } from '@/components/ui/skeleton'
import { Link, permanentRedirect } from '@/i18n/navigation'
import type { Locale } from '@/i18n/routing'
import { getViewer } from '@/lib/session'
import { cn } from '@/lib/utils'
import { searchAll, searchHits } from '../lib/search-api'
import { SEARCH_SEGMENT, searchPath, type SearchSegment, type SearchTab } from '../lib/search-path'
import { searchParamsSchema, type SearchParams } from '../schemas/search-params.schema'
import type { Hit } from '../search.types'
import { HitItems } from './hit-list'
import { HitsLoadMore } from './hits-load-more'
import { SearchStart } from './search-start'
import { SearchTabs } from './search-tabs'

type RawSearchParams = Record<string, string | string[] | undefined>

/** The feed draws the posts: the page (app/) hands these in, as features never import each other. */
export type SearchPostsSlots = {
  /** All's posts: what the search already brought, raw. */
  all: (raw: readonly unknown[], empty: ReactNode) => ReactNode
  /** The Posts tab, or an asset's content by its id, 20 at a time. */
  list: (args: { q?: string; asset?: string; emptyTitle: string }) => ReactNode
}

export function parseSearchQuery(raw: RawSearchParams): SearchParams {
  return searchParamsSchema.parse(raw)
}

/**
 * The locale's word passes; the other one redirects to it with its query, as submit/publicar
 * (specs/search Q7): /es/search goes to /es/buscar with a 308.
 */
export function checkSearchSegment(segment: SearchSegment, locale: Locale, raw: RawSearchParams) {
  if (SEARCH_SEGMENT[locale] === segment) return
  const query = new URLSearchParams()
  for (const [key, value] of Object.entries(raw)) {
    if (typeof value === 'string') query.set(key, value)
  }
  const search = query.toString()
  permanentRedirect({ href: `/${SEARCH_SEGMENT[locale]}${search ? `?${search}` : ''}`, locale })
}

/** "“btc” — Search on Asinko", never indexed, with its URL in each locale (SR-22). */
export async function searchMetadata(locale: Locale, raw: RawSearchParams): Promise<Metadata> {
  const t = await getTranslations({ locale, namespace: 'search.page' })
  const { q, type, asset } = parseSearchQuery(raw)
  const pathOf = (each: Locale) => `/${each}${searchPath(each, { q, type, asset })}`
  const title = q ? t('title', { q }) : asset ? t('title', { q: `$${asset}` }) : t('titleEmpty')
  return {
    title,
    robots: { index: false, follow: true },
    alternates: {
      canonical: pathOf(locale),
      languages: {
        en: pathOf('en'),
        es: pathOf('es'),
        pt: pathOf('pt'),
        'x-default': pathOf('en'),
      },
    },
  }
}

/**
 * The results page (specs/search SR-17 to SR-22): the heading, the tabs and the results, which
 * stream in on their own. Without a text, the field and the recents, as the empty panel (SR-21).
 * A failure is said in its place: the heading and the tabs still work (SR-20).
 */
export function SearchPage({
  locale,
  query,
  posts,
  asset,
}: {
  locale: Locale
  query: SearchParams
  posts: SearchPostsSlots
  /** An asset's results (SR-19), drawn by the page. */
  asset?: ReactNode
}) {
  const t = useTranslations('search.page')
  const q = query.q ?? ''

  if (query.asset && asset) return <div className="px-4 pt-4 sm:pt-0 md:px-3">{asset}</div>

  if (!q) {
    return (
      <div className="flex flex-col gap-4 px-4 pt-4 sm:pt-0 md:px-3">
        <h1 className="type-page-title">{t('headingEmpty')}</h1>
        <SearchStart />
      </div>
    )
  }

  const tab = query.type ?? null
  return (
    <div className="flex flex-col gap-4 pt-4 sm:pt-0">
      <div className="flex flex-col gap-3 px-4 md:px-3">
        <h1 className="type-page-title break-words">{t('heading', { q })}</h1>
        <SearchTabs locale={locale} q={q} active={tab} />
      </div>
      {/* A key per tab: changing it shows the skeleton again instead of the old list. */}
      <Suspense key={`${tab}:${q}`} fallback={<ResultsSkeleton groups={tab === 'groups'} />}>
        {tab === null ? (
          <AllResults locale={locale} q={q} posts={posts} />
        ) : tab === 'posts' ? (
          q.length < 2 ? (
            <EmptyState size="section" title={t('twoLetters')} />
          ) : (
            posts.list({ q, emptyTitle: t('noResults', { q, tab: t('tabNames.posts') }) })
          )
        ) : (
          <TabResults tab={tab} q={q} />
        )}
      </Suspense>
    </div>
  )
}

/** All (SR-18): three of each kind, each with "See all", and the posts the search brought. */
async function AllResults({
  locale,
  q,
  posts,
}: {
  locale: Locale
  q: string
  posts: SearchPostsSlots
}) {
  const t = await getTranslations('search')
  const result = await searchAll(q)
  if (!result.ok) return <Failed locale={locale} q={q} />
  const signedIn = (await getViewer()) !== null
  const { assets, groups, users, content } = result.data

  // People go to the right column from lg, as Reddit's (PO, 2026-12-07); below it there is no
  // right column and they stay here (the same content in every size, seo.md). Groups stay here in
  // every size, the column repeating them, as Reddit's (PO, 2026-12-12, specs/search-groups Q3).
  // Every section shows, empty or not, as Reddit's (PO, 2026-12-07): what was not found is said.
  const section = (tab: Exclude<SearchTab, 'posts'>, hits: Hit[], className?: string) => (
    <Section
      className={className}
      title={t(`sections.${tab}`)}
      seeAll={hits.length ? searchPath(locale, { q, type: tab }) : null}
      seeAllLabel={t(`page.seeAllOf.${tab}`)}
      seeAllText={t('page.seeAll')}
    >
      {hits.length ? (
        <ul>
          {/* All's groups are cut to two lines (specs/search-groups R-03). */}
          <HitItems hits={hits} signedIn={signedIn} groupVariant="compact" />
        </ul>
      ) : (
        <None>{t(`page.none.${tab}`, { q })}</None>
      )}
    </Section>
  )

  return (
    <div className="flex flex-col gap-6">
      {section('assets', assets)}
      {section('groups', groups)}
      {section('users', users, 'lg:hidden')}
      <Section
        title={t('sections.posts')}
        seeAll={content.length ? searchPath(locale, { q, type: 'posts' }) : null}
        seeAllLabel={t('page.seeAllOf.posts')}
        seeAllText={t('page.seeAll')}
      >
        {content.length ? (
          // Its own "none" too, when none of what came can be drawn.
          posts.all(content, <None>{t('page.none.posts', { q })}</None>)
        ) : (
          // One letter never searches posts (the backend): it says so instead of "none".
          <None>{q.length < 2 ? t('page.twoLetters') : t('page.none.posts', { q })}</None>
        )}
      </Section>
    </div>
  )
}

/** Assets, Groups or People (SR-18): 20 rows at a time. */
async function TabResults({ tab, q }: { tab: Exclude<SearchTab, 'posts'>; q: string }) {
  const t = await getTranslations('search.page')
  const result = await searchHits(tab, q)
  if (!result.ok) {
    return <EmptyState size="section" title={t('failed')} description={t('failedHint')} />
  }
  const signedIn = (await getViewer()) !== null
  const hits = [...result.data.assets, ...result.data.groups, ...result.data.users]
  if (!hits.length) {
    return (
      <EmptyState
        size="section"
        title={t('noResults', { q, tab: t(`tabNames.${tab}`) })}
        description={t('tryOther')}
      />
    )
  }
  return (
    <>
      <ul>
        <HitItems hits={hits} signedIn={signedIn} />
      </ul>
      {result.data.nextCursor && <HitsLoadMore tab={tab} q={q} cursor={result.data.nextCursor} />}
    </>
  )
}

function Section({
  className,
  title,
  seeAll,
  seeAllLabel,
  seeAllText,
  children,
}: {
  className?: string
  title: string
  /** null: nothing to see, no link. */
  seeAll: string | null
  seeAllLabel: string
  seeAllText: string
  children: ReactNode
}) {
  return (
    <section className={cn('flex flex-col gap-1', className)}>
      <div className="flex items-center justify-between px-4 md:px-3">
        <h2 className="type-section text-muted-foreground">{title}</h2>
        {seeAll && (
          <Link
            href={seeAll}
            aria-label={seeAllLabel}
            className="inline-flex min-h-11 items-center rounded-full px-2 type-action text-muted-foreground outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50"
          >
            {seeAllText} <span aria-hidden>→</span>
          </Link>
        )}
      </div>
      {children}
    </section>
  )
}

/** What a section did not find (PO, 2026-12-07). */
function None({ children }: { children: ReactNode }) {
  return (
    <p className="px-4 py-3 type-small wrap-anywhere text-muted-foreground md:px-3">{children}</p>
  )
}

async function Failed({ locale, q }: { locale: Locale; q: string }) {
  const t = await getTranslations('search.page')
  return (
    <EmptyState
      size="section"
      title={t('failed')}
      description={t('failedHint')}
      action={
        <Link
          href={searchPath(locale, { q })}
          className="inline-flex h-10 tap items-center rounded-full bg-muted px-4 type-action outline-none hover:bg-muted-hover focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          {t('retry')}
        </Link>
      }
    />
  )
}

/** Rows where the results will be: the Groups tab's are taller, with their description (CLS). */
function ResultsSkeleton({ groups }: { groups: boolean }) {
  if (groups) {
    return (
      <div aria-hidden className="flex flex-col px-4 md:px-3">
        {[0, 1, 2, 3].map((each) => (
          <div key={each} className="flex items-start gap-3 border-b py-3.5 last:border-b-0">
            <Skeleton className="size-12 shrink-0 rounded-md" />
            <div className="flex flex-1 flex-col gap-2 pt-0.5">
              <Skeleton className="h-5 w-1/3" />
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-3 w-1/4" />
            </div>
          </div>
        ))}
      </div>
    )
  }
  return (
    <div aria-hidden className="flex flex-col gap-3 px-4 md:px-3">
      {[0, 1, 2, 3].map((each) => (
        <div key={each} className="flex items-center gap-3">
          <Skeleton className="size-9 rounded-md" />
          <Skeleton className="h-4 w-1/2" />
        </div>
      ))}
    </div>
  )
}
