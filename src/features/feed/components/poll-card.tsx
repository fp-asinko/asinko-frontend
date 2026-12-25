import { ChartBarIcon, ForwardIcon, MessageCircleIcon } from 'lucide-react'
import { useFormatter, useNow, useTranslations } from 'next-intl'
import type { ReactNode } from 'react'
import { CardLink } from '@/components/molecules/card-link'
import { ShareButton } from '@/components/molecules/share-button'
import { FeatureMenu } from '@/components/organisms/featured'
import { Link } from '@/i18n/navigation'
import { pollPath } from '@/lib/polls/paths'
import { pollImageRoute } from '@/lib/share-image/share-metadata'
import { cn } from '@/lib/utils'
import type { PollItem } from '../feed.types'
import { isLongBody } from '../lib/long-body'
import { CARD_ACTION } from './card-action'
import { COMMENT_BOX } from './comment-box'
import { CardByline } from './card-byline'
import { CommentCount } from './comment-count'
import { FeedReasonLine } from './feed-reason-line'
import { PollVoting } from './poll-voting'
import { PostMarkdown } from './post-markdown'
import { SeeAllComments } from './see-all-comments'

/**
 * Poll card of the prototype (H-13): byline, question and the POLL badge on the server; options,
 * results and voting in PollVoting, the client leaf (H-15). The `detail` variant is the poll's own
 * page (specs/poll-create PL-17): the question is the h1, its back button leads the header, and the
 * comment count points to the comments below.
 */
export function PollCard({
  poll,
  variant = 'card',
  leading,
  feedCommunity,
  menu = false,
}: {
  poll: PollItem
  variant?: 'card' | 'detail'
  /** Before the header, as a post's page: its back button. */
  leading?: ReactNode
  /** The community the feed is filtered by: no join button for it (CP-07). */
  feedCommunity?: string
  /** "⋯" to feature it, on your own profile (specs/backend-answer-1020 BA-04). */
  menu?: boolean
}) {
  const t = useTranslations('feed.poll')
  const tc = useTranslations('feed.card')
  const tf = useTranslations('featured')
  const detail = variant === 'detail'
  const Title = detail ? 'h1' : 'h2'
  const path = pollPath(poll.id)
  // Same as a post's (P-006): the compact count, and the full sentence for screen readers.
  const commentsLabel = (
    <>
      <MessageCircleIcon aria-hidden className="size-4" />
      {/* It goes up with each comment sent from the card (specs/card-comment CC-03). */}
      <CommentCount base={poll.commentCount} />
    </>
  )
  // A card opens its poll anywhere on it, as a post's (PL-18, CardLink); its options, Join, the
  // comments and Share keep their own click. The poll's own page is a plain article.
  const Card = detail ? 'article' : CardLink
  const cardProps = detail
    ? {}
    : {
        href: path,
        // What the impressions read: which poll, and the path that opens it (specs/explore-v1).
        'data-content-id': poll.id,
        'data-content-path': path,
        // On the hover's gray, its gray options turn white, or they would vanish into it; not the
        // one highlighted from the pie (PollVoting). Here, on the server: no code in every feed.
        className:
          'transition-colors duration-150 ease-out hover:bg-surface sm:rounded-2xl md:my-1 md:px-3 [&:hover_[data-options]>li:not([data-active])>*]:bg-card',
      }
  const format = useFormatter()
  const now = useNow()
  const closing = poll.isClosed
    ? t('closed')
    : poll.closesAt
      ? t('closes', { time: format.relativeTime(new Date(poll.closesAt), now) })
      : null

  return (
    <Card
      {...(cardProps as { href: string })}
      // The text where a post's is: 12px inside, 4px clear of the lines between cards (PostCard).
      className={cn(
        'px-4 py-4.5 wrap-anywhere md:px-0 md:py-5.5',
        'className' in cardProps && cardProps.className,
      )}
      aria-labelledby={`poll-${poll.id}`}
    >
      {/* Why Explore shows it (specs/explore-v1): a card's, never the poll's own page. */}
      {!detail && poll.reason && <FeedReasonLine reason={poll.reason} />}
      <div className={cn('flex items-center gap-2.5', detail ? 'mb-3.5' : 'mb-2')}>
        {leading}
        <div className="min-w-0 flex-1">
          <CardByline
            author={poll.author}
            community={poll.community}
            publishedAt={poll.publishedAt}
            titleId={`poll-${poll.id}`}
            canJoin={poll.community?.slug !== feedCommunity}
            badge={
              <span className="inline-flex min-h-6 shrink-0 items-center gap-1.25 type-action font-extrabold text-muted-foreground uppercase">
                <ChartBarIcon aria-hidden className="size-3.5" />
                {/* On its page, only the icon on phones, as a thesis's: with Back and Join, the
                    word left the group's handle no room at 360 px (T16). */}
                <span className={cn(detail && 'sr-only sm:not-sr-only')}>{t('badge')}</span>
              </span>
            }
          />
        </div>
        {menu && (
          <div className="relative -my-2">
            <FeatureMenu
              kind="poll"
              id={poll.id}
              label={tf('pollMenu', { title: poll.question })}
            />
          </div>
        )}
      </div>

      {/* The community avatar moved to the header (specs/community-first § 1). */}
      <Title
        id={`poll-${poll.id}`}
        // Focus target when the join button disappears (CF-14); not in the tab order.
        tabIndex={-1}
        className="type-post-title font-medium outline-none"
      >
        {detail ? (
          poll.question
        ) : (
          // The way into the poll's page for the keyboard and screen readers (PL-18): a 24px target
          // on the 22px line, as a post's title.
          <Link
            href={path}
            className="-mb-0.5 inline-block rounded-sm pb-0.5 outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
          >
            {poll.question}
          </Link>
        )}
      </Title>

      {/* Its description (specs/poll-create Q9, PL-13), as a post's body: Markdown on the server,
          6 lines and a native "See more" in a feed, whole on its page. */}
      {poll.description && (
        <div className={cn('group/body type-post-body', detail ? 'mt-3' : 'mt-1.5')}>
          {!detail && isLongBody(poll.description) ? (
            <>
              <div className="line-clamp-6 group-has-[details[open]]/body:line-clamp-none">
                <PostMarkdown>{poll.description}</PostMarkdown>
              </div>
              <details className="group/more mt-1">
                <summary className="inline-flex min-h-6 w-fit cursor-pointer list-none items-center rounded-sm type-action text-muted-foreground outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 [&::-webkit-details-marker]:hidden">
                  <span className="group-open/more:hidden">{tc('seeMore')}</span>
                  <span className="hidden group-open/more:inline">{tc('seeLess')}</span>
                </summary>
              </details>
            </>
          ) : (
            <PostMarkdown className={detail ? 'gap-4' : undefined}>{poll.description}</PostMarkdown>
          )}
        </div>
      )}

      <PollVoting
        id={poll.id}
        options={poll.options}
        totalVotes={poll.totalVotes}
        viewerOptionId={poll.viewerOptionId}
        resultsVisible={poll.resultsVisible}
        resultsVisibility={poll.resultsVisibility}
        isClosed={poll.isClosed}
        allowVoteChange={poll.allowVoteChange}
        closing={closing}
        seeAll={<SeeAllComments href={path} />}
        onPage={
          detail
            ? {
                comments: (
                  <a href="#comments" className={CARD_ACTION}>
                    {commentsLabel}
                  </a>
                ),
                box: COMMENT_BOX,
              }
            : undefined
        }
        // As a post's (PL-21): the share window with the poll's image.
        share={
          <ShareButton
            href={path}
            share={{ kind: 'post', text: poll.question, preview: pollImageRoute(poll.id) }}
            className={cn(CARD_ACTION, 'min-w-8 justify-center')}
          >
            <ForwardIcon aria-hidden className="size-4" />
            {/* Its name in phones too, where only the icon shows. */}
            <span className="sr-only sm:not-sr-only">{tc('share')}</span>
          </ShareButton>
        }
        commentsLabel={commentsLabel}
      />
    </Card>
  )
}
