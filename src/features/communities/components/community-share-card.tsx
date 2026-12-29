import { ShareGlyph, ShareHeroCard, ShareStats } from '@/components/organisms/share-image/parts'
import { SHARE_COLORS as C } from '@/lib/share-image/colors'

/** What a group's or an asset's share image shows (specs/share-cards SC-17, SC-18). */
export type CommunityShareCardData = {
  logoSrc: string
  bannerSrc: string | null
  avatarSrc: string | null
  /** Its slug (a group) or symbol (an asset): the identity color, as the page's. */
  colorKey: string
  /** #macro, $BTC */
  handle: string
  /** Its name, only when it says more than the handle. */
  name: string | null
  /** Already cut to two lines; null without one. */
  description: string | null
  /** Its members. */
  stats: { value: string; label: string }[]
  /** An asset's price and the day's change, formatted (SC-18); null without one. */
  market: { price: string; change: string | null; direction: 'up' | 'down' | null } | null
}

/**
 * A group's or an asset's image for other apps (specs/share-cards SC-17, SC-18): its header drawn,
 * the banner, the avatar, the handle and its name, the description and its members. An asset adds
 * its price and the day's change in green or red, with its arrow and its sign.
 */
export function CommunityShareCard({
  logoSrc,
  bannerSrc,
  avatarSrc,
  colorKey,
  handle,
  name,
  description,
  stats,
  market,
}: CommunityShareCardData) {
  const tone =
    market?.direction === 'up'
      ? C.bullish
      : market?.direction === 'down'
        ? C.bearish
        : C.mutedForeground
  return (
    <ShareHeroCard
      logoSrc={logoSrc}
      bannerSrc={bannerSrc}
      avatarSrc={avatarSrc}
      colorKey={colorKey}
      handle={handle}
      round={false}
      title={handle}
      subtitle={name}
      line={description}
      footer={
        <div style={{ display: 'flex', alignItems: 'flex-end', gap: 64 }}>
          {market && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
              <div style={{ display: 'flex', fontSize: 48, fontWeight: 700, letterSpacing: -1 }}>
                {market.price}
              </div>
              {market.change && (
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 6,
                    fontSize: 26,
                    fontWeight: 700,
                    color: tone,
                  }}
                >
                  {market.direction && (
                    <ShareGlyph glyph={market.direction} size={24} color={tone} />
                  )}
                  {market.change}
                </div>
              )}
            </div>
          )}
          <ShareStats stats={stats} />
        </div>
      }
    />
  )
}
