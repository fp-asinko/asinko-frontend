import { ImageResponse } from 'next/og'
import { getFormatter, getTranslations } from 'next-intl/server'
import { CommunityShareCard } from '@/features/communities/components/community-share-card'
import { getAssetSummary } from '@/features/communities/lib/asset-api'
import { getCommunityPage } from '@/features/communities/lib/community-api'
import { assetShareMarket, cutText, membersStat } from '@/features/communities/lib/share-card-data'
import { shareMessages } from '@/features/communities/lib/share-messages'
import { safeLocale } from '@/i18n/safe-locale'
import { loadShareImage } from '@/lib/share-image/remote-image'
import { shareFonts } from '@/lib/share-image/share-image'
import { SHARE_CONTENT_TYPE, SHARE_HEADERS, SHARE_SIZE } from '@/lib/share-image/share-size'
import { LOGO_SRC } from '../../_share/brand'
import { GenericShareCard } from '../../_share/generic-card'

// An asset's image for other apps (specs/share-cards SC-18): its community's header, with its price
// and the day's change. An asset without a community (BA-09) shows its own name and logo; one that
// is not in the catalog gets the brand's image (SC-03).

// Per asset, at request time, as a post's.
export const dynamic = 'force-dynamic'

type Params = { locale: string; symbol: string }

async function shownAsset(symbol: string) {
  const asset = await getAssetSummary(decodeURIComponent(symbol))
  if (!asset.ok) return null
  // Its community by its linkedCommunity, never by its symbol (specs/backend-answer-1020).
  const page = asset.data.communitySlug ? await getCommunityPage(asset.data.communitySlug) : null
  return { asset: asset.data, page: page?.ok ? page.data : null }
}

/**
 * Its id only: the page names this image with its alt (shareImage in communityMetadata). Reading
 * the page here would read the session's cookies, which Next does not allow in this segment.
 */
export function generateImageMetadata() {
  return [{ id: 'card', size: SHARE_SIZE, contentType: SHARE_CONTENT_TYPE }]
}

export default async function Image({ params }: { params: Promise<Params> }) {
  const { locale: rawLocale, symbol } = await params
  const locale = safeLocale(rawLocale)
  const [shown, fonts] = await Promise.all([shownAsset(symbol), shareFonts()])
  const options = { ...SHARE_SIZE, fonts, headers: SHARE_HEADERS }

  if (!shown) {
    const t = await getTranslations({ locale, namespace: 'metadata' })
    return new ImageResponse(<GenericShareCard tagline={t('description')} />, options)
  }

  const { asset, page } = shown
  const [m, format, bannerSrc, avatarSrc] = await Promise.all([
    shareMessages(locale),
    getFormatter({ locale }),
    loadShareImage(page?.bannerUrl ?? null),
    loadShareImage(page?.avatarUrl ?? asset.logoUrl),
  ])
  return new ImageResponse(
    <CommunityShareCard
      logoSrc={LOGO_SRC}
      bannerSrc={bannerSrc}
      avatarSrc={avatarSrc}
      colorKey={page?.slug ?? asset.symbol}
      handle={asset.handle}
      name={cutText(asset.name, 48)}
      description={cutText(page?.description ?? null, 120)}
      stats={page ? [membersStat(page, format, m)] : []}
      market={assetShareMarket(asset.market, format)}
    />,
    options,
  )
}
