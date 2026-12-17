import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { getTranslations } from 'next-intl/server'
import { BackButton } from '@/components/molecules/back-button'
import { env } from '@/env'
import { buildAlternates, OG_LOCALES } from '@/i18n/alternates'
import { safeLocale } from '@/i18n/safe-locale'
import { getOrThrow } from '@/lib/api'
import { pollPath } from '@/lib/polls/paths'
import { pollImagePath, shareImage } from '@/lib/share-image/share-metadata'
import type { PollItem } from '../feed.types'
import { getPoll } from '../lib/poll-api'
import { pollSummary } from '../lib/poll-summary'
import { postExcerpt } from '../lib/post-excerpt'
import { commentsQuerySchema } from '../schemas/comments-query.schema'
import { CommentThread } from './comment-thread'
import { PollCard } from './poll-card'
import { PostComments } from './post-comments'
import { ScrollToTop } from './scroll-to-top'

/** Long enough for a search result's snippet, as a post's excerpt. */
const DESCRIPTION_MAX = 160

/**
 * Title, description, canonical, hreflang and share image of a poll's page (specs/poll-create
 * PL-20): the question, and its description or else its options as the description. A poll that does not resolve gets no
 * metadata: the page is a 404.
 */
export async function pollMetadata(id: string, rawLocale: string): Promise<Metadata> {
  const locale = safeLocale(rawLocale)
  const result = await getPoll(id)
  if (!result.ok) return {}
  const poll = result.data
  const title = poll.question
  // Its own description as plain text when it has one (Q9); else its options, "Yes · No · Maybe".
  const description =
    (poll.description && postExcerpt(poll.description)) ||
    pollSummary(poll.options, DESCRIPTION_MAX)
  // The page's openGraph replaces the layout's: the site's name goes again (specs/share-preview).
  const site = await getTranslations({ locale, namespace: 'metadata' })
  const image = shareImage(pollImagePath(locale, poll.id), title)
  return {
    title,
    description,
    alternates: buildAlternates(env.NEXT_PUBLIC_SITE_URL, locale, pollPath(poll.id)),
    openGraph: {
      title,
      description,
      siteName: site('title'),
      locale: OG_LOCALES[locale],
      type: 'article',
      ...image.openGraph,
    },
    twitter: image.twitter,
  }
}

/**
 * The poll of a /poll/{id} page (PL-19): one that does not exist, or an invalid id, is the
 * not-found page. Any other failure throws: the poll is the page's main content (error.tsx).
 */
export async function resolvePollRoute(id: string): Promise<PollItem> {
  const result = await getPoll(id)
  if (!result.ok && (result.code === 'NOT_FOUND' || result.code === 'INVALID')) notFound()
  return getOrThrow(result)
}

/**
 * A poll's own page (PL-17): its card whole, the question as the h1 and its back button, then its
 * comments, as a post's, in the order and with the search of the URL: user input, validated here.
 * Not in "Recently viewed": its list shows each item's score, and a poll has none.
 */
export function PollDetail({
  poll,
  searchParams,
}: {
  poll: PollItem
  searchParams: Record<string, string | string[] | undefined>
}) {
  return (
    <CommentThread>
      <ScrollToTop id={poll.id} />
      <PollCard poll={poll} variant="detail" leading={<BackButton variant="plain" />} />
      <PostComments
        target={{ kind: 'poll', id: poll.id }}
        path={pollPath(poll.id)}
        count={poll.commentCount}
        closed={false}
        query={commentsQuerySchema.parse(searchParams)}
      />
    </CommentThread>
  )
}
