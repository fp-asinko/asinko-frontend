import { ImageResponse } from 'next/og'
import { getFormatter, getTranslations } from 'next-intl/server'
import { ThesisShareCard } from '@/features/feed/components/thesis-share-card'
import type { ThesisItem } from '@/features/feed/feed.types'
import { getThesis } from '@/features/feed/lib/thesis-api'
import { safeLocale } from '@/i18n/safe-locale'
import { loadShareImage } from '@/lib/share-image/remote-image'
import { clampTitle, shareFonts } from '@/lib/share-image/share-image'
import { SHARE_CONTENT_TYPE, SHARE_HEADERS, SHARE_SIZE } from '@/lib/share-image/share-size'
import { betOf } from '@/lib/theses/bet'
import { thesisPrice } from '@/lib/theses/price'
import { getThesisTitle } from '@/lib/theses/thesis-title'
import { LOGO_SRC } from '../../_share/brand'
import { GenericShareCard } from '../../_share/generic-card'
import { liveAuthor } from '@/features/feed/lib/authors'

// A thesis's image for other apps (specs/thesis-detail TD-11, specs/share-cards SC-12, SC-13): its
// claim (its bet without one, P-042) and its ticket, as the app draws it, with its author's accuracy.
// One that cannot be shown gets the brand's image.

// Per thesis, at request time: the read goes through the session's cookies (getViewer).
export const dynamic = 'force-dynamic'

type Params = { locale: string; id: string }

async function shownThesis(id: string) {
  const result = await getThesis(id)
  return result.ok ? result.data : null
}

/** Its alt text is the claim, or its bet. */
export async function generateImageMetadata({ params }: { params: Params }) {
  const locale = safeLocale(params.locale)
  const thesis = await shownThesis(params.id)
  const t = await getTranslations({ locale, namespace: 'metadata' })
  return [
    {
      id: 'card',
      alt: thesis ? await getThesisTitle(thesis.claim, betOf(thesis), locale) : t('description'),
      size: SHARE_SIZE,
      contentType: SHARE_CONTENT_TYPE,
    },
  ]
}

export default async function Image({ params }: { params: Promise<Params> }) {
  const { locale: rawLocale, id } = await params
  const locale = safeLocale(rawLocale)
  const [thesis, fonts] = await Promise.all([shownThesis(id), shareFonts()])
  const options = { ...SHARE_SIZE, fonts, headers: SHARE_HEADERS }

  if (!thesis) {
    const t = await getTranslations({ locale, namespace: 'metadata' })
    return new ImageResponse(<GenericShareCard tagline={t('description')} />, options)
  }

  const [t, ts, tShare, format, assetLogo] = await Promise.all([
    getTranslations({ locale, namespace: 'thesisTicket' }),
    getTranslations({ locale, namespace: 'thesisSummary' }),
    getTranslations({ locale, namespace: 'shareImage' }),
    getFormatter({ locale }),
    loadShareImage(thesis.asset?.logoUrl ?? null),
  ])
  const day = (iso: string) => format.dateTime(new Date(iso), { dateStyle: 'medium' })
  const open = thesis.state === 'open'
  const community = thesis.community
  const accuracy = liveAuthor(thesis.author)?.accuracyRate
  return new ImageResponse(
    <ThesisShareCard
      logoSrc={LOGO_SRC}
      claim={clampTitle(await getThesisTitle(thesis.claim, betOf(thesis), locale), 90)}
      community={
        // A deleted account's channel is `#del_…`: no header (specs/backend-answer-1230 BR-02).
        community && !(community.personal && thesis.author?.deleted)
          ? {
              handle: community.personal
                ? (liveAuthor(thesis.author)?.handle ?? community.handle)
                : community.handle,
              colorKey: community.personal
                ? (liveAuthor(thesis.author)?.username ?? community.slug)
                : community.slug,
              person: community.personal,
            }
          : null
      }
      asset={
        thesis.asset ? { label: t('asset'), symbol: thesis.asset.symbol, logoSrc: assetLogo } : null
      }
      conviction={{
        label: t('conviction'),
        level: thesis.conviction,
        name: ts(`conviction.${thesis.conviction}`),
      }}
      target={
        thesis.target
          ? {
              label: t('target'),
              direction: thesis.target.direction,
              value: `${t(`direction.${thesis.target.direction}`)} ${thesisPrice(format, thesis.target.price)}`,
            }
          : null
      }
      standing={
        open
          ? {
              label: t('deadline'),
              value: t('left', {
                date: day(thesis.deadline),
                left: format.relativeTime(new Date(thesis.deadline), new Date()),
                hasLeft: 'yes',
              }),
            }
          : { label: t('result'), value: standingText(thesis, t, day, format) }
      }
      state={thesis.state}
      stamp={open ? null : ts(`state.${thesis.state}`)}
      byline={[
        liveAuthor(thesis.author)?.handle ?? null,
        accuracy === null || accuracy === undefined
          ? null
          : tShare('accuracy', { rate: format.number(accuracy, { style: 'percent' }) }),
      ]}
    />,
    options,
  )
}

type Translator = Awaited<ReturnType<typeof getTranslations<'thesisTicket'>>>

/** How a closed thesis ended, in a line short enough for the stub (as the ticket's Standing). */
function standingText(
  thesis: ThesisItem,
  t: Translator,
  day: (iso: string) => string,
  format: Awaited<ReturnType<typeof getFormatter>>,
): string {
  if (thesis.state === 'correct' || thesis.state === 'incorrect') {
    return thesis.resolution
      ? t('standing.resolved', {
          outcome: thesis.state,
          date: day(thesis.resolution.at),
          price:
            thesis.resolution.price === null ? '' : thesisPrice(format, thesis.resolution.price),
          hasPrice: thesis.resolution.price === null ? 'no' : 'yes',
          // Who resolved it stays on its page: the stub has room for one line.
          source: 'unknown',
        })
      : t('standing.resolvedNoDate', { outcome: thesis.state })
  }
  if (thesis.state === 'cancelled') {
    return thesis.cancellation
      ? t('standing.cancelled', { date: day(thesis.cancellation.at), reason: '', hasReason: 'no' })
      : t('standing.cancelledNoDate')
  }
  return t(thesis.state === 'expired' ? 'standing.expired' : 'standing.disputed')
}
