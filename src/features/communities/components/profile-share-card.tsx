import { ShareHeroCard, ShareStats } from '@/components/organisms/share-image/parts'
import { SHARE_COLORS as C } from '@/lib/share-image/colors'

/** What a profile's share image shows (specs/share-cards SC-14, SC-15): translated and formatted. */
export type ProfileShareCardData = {
  logoSrc: string
  bannerSrc: string | null
  avatarSrc: string | null
  /** The username: the identity color, as the page's. */
  colorKey: string
  /** Their name, or @username without one. */
  name: string
  /** @maria, when the name is not it already. */
  handle: string | null
  founder: boolean
  /** Their headline, already cut; null without one. */
  headline: string | null
  /** Accuracy, theses resolved and followers, or followers alone with `note`. */
  stats: { value: string; label: string }[]
  /** "No resolved theses yet", in the accuracy's place. */
  note: string | null
}

/**
 * A profile's image for other apps (specs/share-cards SC-14, SC-15): its header drawn, not a
 * capture of the page. The banner, the photo, the name with a founder's dot, @username and the
 * headline, then the track record: accuracy, theses resolved and followers.
 */
export function ProfileShareCard({
  logoSrc,
  bannerSrc,
  avatarSrc,
  colorKey,
  name,
  handle,
  founder,
  headline,
  stats,
  note,
}: ProfileShareCardData) {
  return (
    <ShareHeroCard
      logoSrc={logoSrc}
      bannerSrc={bannerSrc}
      avatarSrc={avatarSrc}
      colorKey={colorKey}
      handle={colorKey}
      round
      title={name}
      mark={
        founder ? (
          <div
            data-founder
            style={{
              display: 'flex',
              width: 16,
              height: 16,
              borderRadius: 8,
              background: C.brandDot,
            }}
          />
        ) : undefined
      }
      subtitle={handle}
      line={headline}
      footer={
        <div style={{ display: 'flex', alignItems: 'flex-end', gap: 64 }}>
          {note && (
            <div style={{ display: 'flex', fontSize: 30, fontWeight: 700, paddingBottom: 6 }}>
              {note}
            </div>
          )}
          <ShareStats stats={stats} />
        </div>
      }
    />
  )
}
