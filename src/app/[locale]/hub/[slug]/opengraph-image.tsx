import { ImageResponse } from 'next/og'
import { getFormatter, getTranslations } from 'next-intl/server'
import { CommunityShareCard } from '@/features/communities/components/community-share-card'
import { getCommunityPage } from '@/features/communities/lib/community-api'
import { cutText, membersStat } from '@/features/communities/lib/share-card-data'
import { shareMessages } from '@/features/communities/lib/share-messages'
import { safeLocale } from '@/i18n/safe-locale'
import { loadShareImage } from '@/lib/share-image/remote-image'
import { shareFonts } from '@/lib/share-image/share-image'
import { SHARE_CONTENT_TYPE, SHARE_HEADERS, SHARE_SIZE } from '@/lib/share-image/share-size'
import { LOGO_SRC } from '../../_share/brand'
import { GenericShareCard } from '../../_share/generic-card'

// A group's image for other apps (specs/share-cards SC-17): its header drawn, with its description
// and its members. One that cannot be shown, or is not a group, gets the brand's image (SC-03).

// Per group, at request time, as a post's.
export const dynamic = 'force-dynamic'

type Params = { locale: string; slug: string }

async function shownGroup(slug: string) {
  const result = await getCommunityPage(decodeURIComponent(slug))
  return result.ok && result.data.kind === 'group' ? result.data : null
}

/**
 * Its id only: the page names this image with its alt (shareImage in communityMetadata). Reading
 * the page here would read the session's cookies, which Next does not allow in this segment.
 */
export function generateImageMetadata() {
  return [{ id: 'card', size: SHARE_SIZE, contentType: SHARE_CONTENT_TYPE }]
}

export default async function Image({ params }: { params: Promise<Params> }) {
  const { locale: rawLocale, slug } = await params
  const locale = safeLocale(rawLocale)
  const [group, fonts] = await Promise.all([shownGroup(slug), shareFonts()])
  const options = { ...SHARE_SIZE, fonts, headers: SHARE_HEADERS }

  if (!group) {
    const t = await getTranslations({ locale, namespace: 'metadata' })
    return new ImageResponse(<GenericShareCard tagline={t('description')} />, options)
  }

  const [m, format, bannerSrc, avatarSrc] = await Promise.all([
    shareMessages(locale),
    getFormatter({ locale }),
    loadShareImage(group.bannerUrl),
    loadShareImage(group.avatarUrl),
  ])
  return new ImageResponse(
    <CommunityShareCard
      logoSrc={LOGO_SRC}
      bannerSrc={bannerSrc}
      avatarSrc={avatarSrc}
      colorKey={group.slug}
      handle={group.handle}
      name={cutText(group.subtitle, 48)}
      description={cutText(group.description, 120)}
      stats={[membersStat(group, format, m)]}
      market={null}
    />,
    options,
  )
}
