import { ImageResponse } from 'next/og'
import { getFormatter, getTranslations } from 'next-intl/server'
import { ProfileShareCard } from '@/features/communities/components/profile-share-card'
import { getProfileDetails } from '@/features/communities/lib/profile-api'
import { cutText, profileShareStats } from '@/features/communities/lib/share-card-data'
import { shareMessages } from '@/features/communities/lib/share-messages'
import { safeLocale } from '@/i18n/safe-locale'
import { loadShareImage } from '@/lib/share-image/remote-image'
import { shareFonts } from '@/lib/share-image/share-image'
import { SHARE_CONTENT_TYPE, SHARE_HEADERS, SHARE_SIZE } from '@/lib/share-image/share-size'
import { LOGO_SRC } from '../../_share/brand'
import { GenericShareCard } from '../../_share/generic-card'

// A profile's image for other apps (specs/share-cards SC-14 to SC-16): its header and its track
// record, drawn. A private profile, or one that cannot be shown, gets the brand's image (SC-03):
// nothing its page would not show to a visitor.

// Per profile, at request time, as a post's.
export const dynamic = 'force-dynamic'

type Params = { locale: string; username: string }

async function shownProfile(username: string) {
  const result = await getProfileDetails(decodeURIComponent(username))
  return result.ok && result.data.isPublic ? result.data : null
}

/**
 * Its id only: the page names this image with its alt (shareImage in communityMetadata). Reading
 * the page here would read the session's cookies, which Next does not allow in this segment.
 */
export function generateImageMetadata() {
  return [{ id: 'card', size: SHARE_SIZE, contentType: SHARE_CONTENT_TYPE }]
}

export default async function Image({ params }: { params: Promise<Params> }) {
  const { locale: rawLocale, username } = await params
  const locale = safeLocale(rawLocale)
  const [profile, fonts] = await Promise.all([shownProfile(username), shareFonts()])
  const options = { ...SHARE_SIZE, fonts, headers: SHARE_HEADERS }

  if (!profile) {
    const t = await getTranslations({ locale, namespace: 'metadata' })
    return new ImageResponse(<GenericShareCard tagline={t('description')} />, options)
  }

  const [m, format, bannerSrc, avatarSrc] = await Promise.all([
    shareMessages(locale),
    getFormatter({ locale }),
    loadShareImage(profile.bannerUrl),
    loadShareImage(profile.avatarUrl),
  ])
  const { stats, note } = profileShareStats(profile, format, m)
  return new ImageResponse(
    <ProfileShareCard
      logoSrc={LOGO_SRC}
      bannerSrc={bannerSrc}
      avatarSrc={avatarSrc}
      colorKey={profile.username}
      name={cutText(profile.displayName, 32) ?? `@${profile.username}`}
      handle={profile.displayName ? `@${profile.username}` : null}
      founder={profile.founder}
      headline={cutText(profile.headline, 70)}
      stats={stats}
      note={note}
    />,
    options,
  )
}
