import { getFormatter, getTranslations } from 'next-intl/server'
import { Suspense, type ReactNode } from 'react'
import { Delta } from '@/components/molecules/delta'
import { UserAvatar } from '@/components/molecules/user-avatar'
import { EmptyState } from '@/components/organisms/empty-state'
import { Skeleton } from '@/components/ui/skeleton'
import { Link } from '@/i18n/navigation'
import type { Locale } from '@/i18n/routing'
import { lookupAsset } from '../lib/search-api'
import { searchPath } from '../lib/search-path'
import type { AssetHit } from '../search.types'

/**
 * An asset's results (specs/search SR-19): its card with the price, the day and its page, and what
 * is published about it below. A symbol in several markets lists them to choose, as the thesis
 * form; one that does not exist says so.
 */
export async function AssetResults({
  locale,
  symbol,
  exchange,
  content,
}: {
  locale: Locale
  symbol: string
  exchange?: string
  /** The related posts, drawn by the feed (the page joins both features). */
  content: (assetId: string, emptyTitle: string) => ReactNode
}) {
  const t = await getTranslations('search.asset')
  const result = await lookupAsset(symbol, exchange)
  const handle = `$${symbol.toUpperCase()}`

  if (!result.ok) {
    const page = await getTranslations('search.page')
    return (
      <>
        <h1 className="type-page-title">{t('heading', { symbol: handle })}</h1>
        <EmptyState size="section" title={page('failed')} description={page('failedHint')} />
      </>
    )
  }

  const found = result.data
  if (found.kind === 'missing') {
    return (
      <>
        <h1 className="type-page-title">{t('heading', { symbol: handle })}</h1>
        <EmptyState
          size="section"
          title={t('missing', { symbol: handle })}
          description={t('missingHint')}
        />
      </>
    )
  }

  if (found.kind === 'ambiguous') {
    return (
      <div className="flex flex-col gap-3">
        <h1 className="type-page-title">{t('heading', { symbol: handle })}</h1>
        <p className="text-muted-foreground">{t('ambiguous', { symbol: handle })}</p>
        <ul className="flex flex-col gap-2">
          {found.markets.map((market) => (
            <li key={`${market.symbol}:${market.exchange}`}>
              <Link
                href={searchPath(locale, { asset: market.symbol, exchange: market.exchange })}
                className="flex min-h-12 items-center gap-3 rounded-lg border px-3 outline-none hover:bg-surface focus-visible:ring-3 focus-visible:ring-ring/50"
              >
                <span className="type-small font-bold">{market.exchange ?? t('noMarket')}</span>{' '}
                <span className="truncate type-meta text-muted-foreground">{market.name}</span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-5">
      <h1 className="type-page-title">{t('heading', { symbol: handle })}</h1>
      <AssetCard asset={found.asset} />
      <section className="-mx-4 flex flex-col gap-2 md:-mx-3">
        <h2 className="px-4 type-section text-muted-foreground md:px-3">
          {t('related', { symbol: handle })}
        </h2>
        {/* The posts stream in on their own: the card does not wait for them. */}
        <Suspense fallback={<Skeleton className="mx-4 h-40 rounded-xl md:mx-3" />}>
          {content(found.id, t('noContent', { symbol: handle }))}
        </Suspense>
      </section>
    </div>
  )
}

/** Logo, symbol, name, price and day; the day's green on white (design-system.md § Tokens). */
async function AssetCard({ asset }: { asset: AssetHit }) {
  const t = await getTranslations('search.asset')
  const format = await getFormatter()
  return (
    <div className="flex flex-col gap-3 rounded-xl border bg-background p-4">
      <div className="flex items-center gap-3">
        <UserAvatar
          name={`$${asset.symbol}`}
          colorKey={asset.symbol}
          imageUrl={asset.logoUrl}
          size="lg"
          className="shrink-0 rounded-md"
        />
        <div className="flex min-w-0 flex-1 flex-col">
          <span className="type-post-title">${asset.symbol}</span>{' '}
          <span className="truncate type-meta text-muted-foreground">
            {asset.name}
            {asset.exchange && ` · ${asset.exchange}`}
          </span>
        </div>
        {asset.price !== null && (
          <div className="flex shrink-0 flex-col items-end">
            <span className="sr-only">{t('price')}</span>
            <span className="type-post-title tabular-nums">
              {format.number(asset.price, { maximumFractionDigits: asset.price < 1 ? 6 : 2 })}
            </span>{' '}
            {asset.priceChangePct !== null && (
              <Delta value={asset.priceChangePct} className="type-small" />
            )}
          </div>
        )}
      </div>
      <Link
        href={asset.href}
        className="inline-flex min-h-11 items-center self-start rounded-full type-action text-foreground underline-offset-4 outline-none hover:underline focus-visible:ring-3 focus-visible:ring-ring/50"
      >
        {t('seePage')} <span aria-hidden>→</span>
      </Link>
    </div>
  )
}
