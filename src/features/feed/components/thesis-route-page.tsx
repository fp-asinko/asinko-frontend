import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { Suspense } from 'react'
import { getFormatter, getTranslations } from 'next-intl/server'
import { BackButton } from '@/components/molecules/back-button'
import { Skeleton } from '@/components/ui/skeleton'
import { env } from '@/env'
import { buildAlternates, OG_LOCALES } from '@/i18n/alternates'
import { safeLocale } from '@/i18n/safe-locale'
import { getOrThrow } from '@/lib/api'
import { getViewer } from '@/lib/session'
import { shareImage, thesisImagePath } from '@/lib/share-image/share-metadata'
import { betOf } from '@/lib/theses/bet'
import { thesisPrice } from '@/lib/theses/price'
import { getThesisTitle } from '@/lib/theses/thesis-title'
import type { ThesisItem } from '../feed.types'
import { getThesis } from '../lib/thesis-api'
import { PostMarkdown } from './post-markdown'
import { ThesisCard } from './thesis-card'
import { RecordView } from './record-view'
import { GUEST_OWNER } from '@/lib/recently-viewed'
import { ThesisChartSection, ThesisChartSkeleton } from './thesis-chart-section'
import { ThesisMenu } from './thesis-menu'
import { ThesisArguments } from './thesis-arguments'
import { ThesisUpdates } from './thesis-updates'
import { thesisArgumentsQuerySchema } from '../schemas/thesis-arguments-query.schema'
import { channelName, liveAuthor } from '../lib/authors'

/** "Above $150,000 by Dec 3, 2026": the thesis's description, as its summary says it. */
async function targetLine(thesis: ThesisItem, locale: ReturnType<typeof safeLocale>) {
  // The request's formatter: its time zone is the viewer's (specs/local-time). With an explicit
  // locale it is UTC, and a deadline at 23:59 in UTC−3 would say the next day.
  const [t, format] = await Promise.all([
    getTranslations({ locale, namespace: 'thesisSummary' }),
    getFormatter(),
  ])
  const date = format.dateTime(new Date(thesis.deadline), { dateStyle: 'medium' })
  if (!thesis.target) return t('target.none', { date })
  const price = thesisPrice(format, thesis.target.price)
  return t(`target.${thesis.target.direction}`, { price, date })
}

/**
 * Title, description, canonical, hreflang and share image of a thesis's page (TD-11). A thesis
 * that does not resolve gets no metadata: the page is a 404.
 */
export async function thesisMetadata(id: string, rawLocale: string): Promise<Metadata> {
  const locale = safeLocale(rawLocale)
  const result = await getThesis(id)
  if (!result.ok) return {}
  const thesis = result.data
  const [t, site] = await Promise.all([
    getTranslations({ locale, namespace: 'feed.thesis.page' }),
    getTranslations({ locale, namespace: 'metadata' }),
  ])
  // Without a claim, its bet, which already says the asset (P-042, BB-03).
  // In the viewer's zone, like the page (see targetLine); a crawler has no cookie: UTC.
  const name = await getThesisTitle(thesis.claim, betOf(thesis))
  const title =
    thesis.claim && thesis.asset
      ? t('title', { claim: thesis.claim, asset: `$${thesis.asset.symbol}` })
      : name
  const description = await targetLine(thesis, locale)
  const image = shareImage(thesisImagePath(locale, thesis.id), name)
  return {
    title,
    description,
    alternates: buildAlternates(env.NEXT_PUBLIC_SITE_URL, locale, thesis.path),
    openGraph: {
      title,
      description,
      siteName: site('title'),
      locale: OG_LOCALES[locale],
      type: 'article',
      ...image.openGraph,
    },
    twitter: image.twitter,
  }
}

/**
 * The thesis of a /thesis/{id} page (TD-10): one that does not exist, or an invalid id, is the
 * not-found page. Any other failure throws: the thesis is the page's main content (error.tsx).
 */
export async function resolveThesisRoute(id: string): Promise<ThesisItem> {
  const result = await getThesis(id)
  if (!result.ok && (result.code === 'NOT_FOUND' || result.code === 'INVALID')) notFound()
  return getOrThrow(result)
}

/**
 * A thesis's own page (TD-06 to TD-08): its card whole, its ticket saying what it bets on and
 * where it stands (specs/thesis-ticket Q4), and the reasoning; its author's updates, then its arguments, For and Against (specs/thesis-arguments).
 */
export async function ThesisDetail({
  thesis,
  searchParams,
}: {
  thesis: ThesisItem
  /** User input from the URL: validated here (security.md § 5). */
  searchParams: Record<string, string | string[] | undefined>
}) {
  const [viewer, title, card] = await Promise.all([
    getViewer(),
    getThesisTitle(thesis.claim, betOf(thesis)),
    getTranslations('feed.card'),
  ])
  return (
    <>
      {/* Into the right column's "Recently viewed" (specs/recently-viewed RV-11). */}
      <RecordView
        item={recentThesis(thesis, title, card('deletedAccount'))}
        owner={viewer?.id ?? GUEST_OWNER}
      />
      <ThesisCard
        thesis={thesis}
        variant="detail"
        // Under its header, above the ticket (specs/thesis-chart Q3): a secondary section that
        // streams in at its own height, and never holds the thesis back (CH-06).
        chart={
          <Suspense fallback={<ThesisChartSkeleton />}>
            <div className="arrive">
              <ThesisChartSection thesis={thesis} />
            </div>
          </Suspense>
        }
        leading={<BackButton variant="plain" />}
        menu={thesis.canCancel ? <ThesisMenu id={thesis.id} title={title} /> : undefined}
      >
        {/* None without a reasoning (P-042): the ticket says the bet. */}
        {thesis.reasoning && (
          <div className="mt-4 type-post-body">
            <PostMarkdown className="gap-4">{thesis.reasoning}</PostMarkdown>
          </div>
        )}
      </ThesisCard>
      {/* A secondary section: it streams in, and never holds the arguments back. */}
      <Suspense fallback={<UpdatesSkeleton />}>
        <div className="arrive">
          <ThesisUpdates
            thesisId={thesis.id}
            // Its author, while it is open (TA-10). Not canCancel: that one ends in the last 10 %.
            canPublish={
              thesis.state === 'open' &&
              viewer !== null &&
              viewer.username === liveAuthor(thesis.author)?.username
            }
          />
        </div>
      </Suspense>
      <ThesisArguments thesis={thesis} query={thesisArgumentsQuerySchema.parse(searchParams)} />
    </>
  )
}

/** The room of an update while the section loads: no jump when it arrives (CLS). */
function UpdatesSkeleton() {
  return (
    <div aria-hidden className="flex flex-col gap-3 border-t px-4 pt-5 pb-5 md:px-0">
      <Skeleton className="h-4 w-48" />
      <Skeleton className="h-16 w-full rounded-xl" />
    </div>
  )
}

/**
 * A thesis as "Recently viewed" shows it (RV-11): where it bets ($BTC, or its community without an
 * asset), its claim (or its bet without one), its votes, and its arguments as comments.
 */
function recentThesis(thesis: ThesisItem, title: string, deletedLabel: string) {
  const community = thesis.community
  const label = thesis.asset
    ? `$${thesis.asset.symbol}`
    : community && !community.personal
      ? community.handle
      : channelName(thesis.author, community?.handle ?? '', deletedLabel)
  return {
    id: thesis.id,
    href: thesis.path,
    label,
    title,
    kind: 'thesis' as const,
    score: thesis.score,
    comments: thesis.argumentCount.pro + thesis.argumentCount.contra,
  }
}
