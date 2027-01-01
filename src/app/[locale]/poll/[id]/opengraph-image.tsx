import { ImageResponse } from 'next/og'
import { getFormatter, getTranslations } from 'next-intl/server'
import { PollShareCard } from '@/features/feed/components/poll-share-card'
import { getPoll } from '@/features/feed/lib/poll-api'
import { pollShareOptions } from '@/features/feed/lib/poll-share-options'
import { countFormat } from '@/features/feed/lib/count-format'
import { safeLocale } from '@/i18n/safe-locale'
import { clampTitle, shareFonts } from '@/lib/share-image/share-image'
import { SHARE_CONTENT_TYPE, SHARE_HEADERS, SHARE_SIZE } from '@/lib/share-image/share-size'
import { LOGO_SRC } from '../../_share/brand'
import { GenericShareCard } from '../../_share/generic-card'
import { liveAuthor } from '@/features/feed/lib/authors'

// A poll's image for other apps (specs/poll-create PL-20, specs/share-cards SC-10): its question and
// up to three options with their bars. One that cannot be shown gets the brand's image.

// Per poll, at request time: the read goes through the session's cookies (getViewer).
export const dynamic = 'force-dynamic'

type Params = { locale: string; id: string }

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
  const options = { ...SHARE_SIZE, fonts, headers: SHARE_HEADERS }

  if (!poll) {
    const t = await getTranslations({ locale, namespace: 'metadata' })
    return new ImageResponse(<GenericShareCard tagline={t('description')} />, options)
  }

  const [t, format] = await Promise.all([
    getTranslations({ locale, namespace: 'shareImage' }),
    getFormatter({ locale }),
  ])
  const { shown, hidden } = pollShareOptions(poll.options)
  const votes = poll.totalVotes ?? 0
  const community = poll.community
  return new ImageResponse(
    <PollShareCard
      logoSrc={LOGO_SRC}
      question={clampTitle(poll.question, 80)}
      options={shown.map((option) => ({
        label: clampTitle(option.label, 48),
        share: option.share,
        percent: option.share === null ? null : format.number(option.share, { style: 'percent' }),
        leading: option.leading,
      }))}
      more={hidden ? t('moreOptions', { count: hidden }) : null}
      community={
        // A deleted account's channel is `#del_…`: no header (specs/backend-answer-1230 BR-02).
        community && !(community.personal && poll.author?.deleted)
          ? {
              handle: community.personal
                ? (liveAuthor(poll.author)?.handle ?? community.handle)
                : community.handle,
              colorKey: community.personal
                ? (liveAuthor(poll.author)?.username ?? community.slug)
                : community.slug,
              person: community.personal,
            }
          : null
      }
      author={community?.personal ? null : (liveAuthor(poll.author)?.handle ?? null)}
      stats={t('votes', { count: votes, label: format.number(votes, countFormat(votes)) })}
    />,
    options,
  )
}
