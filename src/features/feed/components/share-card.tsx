import {
  ShareByline,
  ShareCommunity,
  ShareFrame,
  ShareLogo,
} from '@/components/organisms/share-image/parts'
import { SHARE_COLORS as C } from '@/lib/share-image/colors'

/** What a post's share image shows (specs/share-cards SC-08 to SC-11): already translated and cut. */
export type ShareCardData = {
  /** The Asinko wordmark as an image (data: URI). */
  logoSrc: string
  /** The title, or a thought's text. */
  title: string
  /** The body's first lines as plain text, already cut; null or empty without room for it. */
  body?: string | null
  /** The post's image as a data: URI, when it has one the card can draw (SC-09). */
  imageSrc?: string | null
  /** A thought: its text larger, no title (SC-08). */
  thought?: boolean
  /** Where it was posted; null when unresolved. */
  community: { handle: string; colorKey: string; person: boolean } | null
  /** @maria, or null for a system post. */
  author: string | null
  /** "128 votes · 6 comments", formatted in the link's language. */
  stats: string
}

/** The width of a post's image on its card: a third of it, to the bleed (SC-09). */
export const SHARE_IMAGE_WIDTH = 420

/**
 * A post's image for other apps (specs/share-cards SC-08 to SC-11, specs/share-preview SP-01): the
 * logo, the community, the title with the body's first lines under it, and who wrote it. A post
 * with an image shows it to the right, as a store's link does. The user's text goes in as text:
 * nothing is parsed (SP-07).
 */
export function ShareCard({
  logoSrc,
  title,
  body,
  imageSrc,
  thought = false,
  community,
  author,
  stats,
}: ShareCardData) {
  const withImage = !!imageSrc
  return (
    <ShareFrame style={{ flexDirection: 'row' }}>
      <div
        style={{
          display: 'flex',
          flex: 1,
          minWidth: 0,
          flexDirection: 'column',
          justifyContent: 'space-between',
          padding: withImage ? '56px 56px 52px 72px' : '56px 72px 52px',
        }}
      >
        <ShareLogo src={logoSrc} />
        <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
          {community && (
            <ShareCommunity
              handle={community.handle}
              colorKey={community.colorKey}
              person={community.person}
            />
          )}
          <div
            style={{
              display: 'flex',
              fontSize: thought ? 50 : withImage ? 52 : 58,
              fontWeight: thought ? 400 : 700,
              lineHeight: thought ? 1.25 : 1.15,
              letterSpacing: thought ? 0 : -1,
            }}
          >
            {title}
          </div>
          {body && !withImage && !thought && (
            <div
              style={{ display: 'flex', fontSize: 30, lineHeight: 1.35, color: C.mutedForeground }}
            >
              {body}
            </div>
          )}
        </div>
        <ShareByline parts={[author, stats]} />
      </div>
      {imageSrc && (
        // eslint-disable-next-line @next/next/no-img-element -- ImageResponse draws <img>, not next/image
        <img
          src={imageSrc}
          alt=""
          width={SHARE_IMAGE_WIDTH}
          height={618}
          style={{ width: SHARE_IMAGE_WIDTH, height: '100%', objectFit: 'cover' }}
        />
      )}
    </ShareFrame>
  )
}
