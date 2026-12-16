import { ImageResponse } from 'next/og'
import { getTranslations } from 'next-intl/server'
import { ShareCard } from '@/features/feed/components/share-card'
import { getPoll } from '@/features/feed/lib/poll-api'
import { pollSummary } from '@/features/feed/lib/poll-summary'
import { safeLocale } from '@/i18n/safe-locale'
import { clampTitle, shareFonts } from '@/lib/share-image/share-image'
import { SHARE_CONTENT_TYPE, SHARE_SIZE } from '@/lib/share-image/share-size'
import { LOGO_SRC } from '../../_share/brand'
import { GenericShareCard } from '../../_share/generic-card'

// A poll's image for other apps (specs/poll-create PL-20), a post's with the question as its title
// and its options under it. One that cannot be shown gets the brand's image.

// Per poll, at request time: the read goes through the session's cookies (getViewer).
export const dynamic = 'force-dynamic'

type Params = { locale: string; id: string }

/** The options line: one row of the card, as a post's stats. */
const OPTIONS_MAX = 70

async function shownPoll(id: string) {
  const result = await getPoll(id)
  return result.ok ? result.data : null
}

/** Its alt text is the question. */
export async function generateImageMetadata({ params }: { params: Params }) {
  const poll = await shownPoll(params.id)
  const t = await getTranslations({ locale: safeLocale(params.locale), namespace: 'metadata' })
  return [
    {
      id: 'card',
      alt: poll?.question ?? t('description'),
      size: SHARE_SIZE,
      contentType: SHARE_CONTENT_TYPE,
    },
  ]
}

export default async function Image({ params }: { params: Promise<Params> }) {
  const { locale: rawLocale, id } = await params
  const locale = safeLocale(rawLocale)
  const [poll, fonts] = await Promise.all([shownPoll(id), shareFonts()])
  const options = { ...SHARE_SIZE, fonts }

  if (!poll) {
    const t = await getTranslations({ locale, namespace: 'metadata' })
    return new ImageResponse(<GenericShareCard tagline={t('description')} />, options)
  }

  const community = poll.community
  return new ImageResponse(
    <ShareCard
      logoSrc={LOGO_SRC}
      title={clampTitle(poll.question)}
      community={
        community
          ? {
              handle: community.personal
                ? (poll.author?.handle ?? community.handle)
                : community.handle,
              colorKey: community.personal
                ? (poll.author?.username ?? community.slug)
                : community.slug,
              person: community.personal,
            }
          : null
      }
      author={community?.personal ? null : (poll.author?.handle ?? null)}
      stats={pollSummary(poll.options, OPTIONS_MAX)}
    />,
    options,
  )
}
