import {
  ArrowBigUpIcon,
  ArrowUpRightIcon,
  ForwardIcon,
  MessageCircleIcon,
  QuoteIcon,
} from 'lucide-react'
import Image from 'next/image'
import { useTranslations } from 'next-intl'
import type { ReactNode } from 'react'
import { ShareButton } from '@/components/molecules/share-button'
import { FeatureMenu } from '@/components/organisms/featured'
import { TagPill } from '@/components/molecules/tag-pill'
import { Link } from '@/i18n/navigation'
import { postImageRoute } from '@/lib/share-image/share-metadata'
import { cn } from '@/lib/utils'
import { CARD_ACTION } from './card-action'
import type { PostItem } from '../feed.types'
import { CardByline } from './card-byline'
import { CardLink } from '@/components/molecules/card-link'
import { FeedReasonLine } from './feed-reason-line'
import { FadeImage } from '@/components/ui/fade-image'
import { CommentCount } from './comment-count'
import { CommentsToggle } from './comments-toggle'
import { isLongBody } from '../lib/long-body'
import { PostMarkdown } from './post-markdown'
import { RelatedPills } from './related-pills'
import { SeeAllComments } from './see-all-comments'
import { VoteControl } from './vote-control'
import { liveAuthor } from '../lib/authors'

/** The card's image width per layout: shared by the image and its blurred fill (one download). */
const IMAGE_SIZES = '(min-width: 1024px) 732px, (min-width: 768px) calc(100vw - 300px), 100vw'

/**
 * Post card of the prototype (H-12), a Server Component: byline, title (17/700), body (15px,
 * Markdown), image or link, and the actions row. A long body is clamped with CSS and expands with a
 * native <details>: no JavaScript.
 *
 * The `detail` variant is the post's own page (specs/post-create-detail § 4): the title is the h1,
 * the body is whole and the comment count points to the comments below.
 */
export function PostCard({
  post,
  variant = 'card',
  fadeImage = false,
  feedCommunity,
  leading,
  menu = false,
}: {
  post: PostItem
  /** `preview`: the post being written (specs/submit-tools ST-01): no links into it, no actions. */
  variant?: 'card' | 'detail' | 'preview'
  /** Fade the image in once loaded: only cards loaded later (D-M1, protects LCP). */
  fadeImage?: boolean
  /** The community the feed is filtered by: no join button for it (CP-07). */
  feedCommunity?: string
  /** Before the header, as Reddit's post page: its back button (specs/post-detail-refresh PD-01). */
  leading?: ReactNode
  /**
   * A profile's list: "⋯" to feature it (specs/profile-showcase PS-07). It only draws on your own
   * profile, which provides what it needs.
   */
  menu?: boolean
}) {
  const PostImage = fadeImage ? FadeImage : Image
  const t = useTranslations('feed.card')
  const tf = useTranslations('featured')
  const detail = variant === 'detail'
  const preview = variant === 'preview'
  const Title = detail ? 'h1' : 'h2'
  // A thought's name, with no title of its own: "Thought by jeppe" (specs/thoughts TH-06).
  const heading = post.author
    ? t('thoughtBy', { author: liveAuthor(post.author)?.username ?? t('deletedAccount') })
    : t('thought')
  const commentCount = (
    <>
      <MessageCircleIcon aria-hidden className="size-4" />
      {/* It goes up with each comment sent from the card (specs/card-comment CC-03). */}
      <CommentCount base={post.commentCount} />
    </>
  )

  // A card opens its post anywhere on it, with a background on hover, as Reddit's (CardLink); the
  // post's own page is a plain article.
  const Card = detail || preview ? 'article' : CardLink
  const cardProps =
    detail || preview
      ? {}
      : {
          href: post.path,
          // What the impressions read: which post, and the path that opens it (specs/explore-v1).
          'data-content-id': post.id,
          'data-content-path': post.path,
          // A rounded box, as Reddit's: the text 12px inside it and 4px clear of the lines between
          // cards (from md). Inside the column, not past it: the list clips what overflows.
          className:
            'transition-colors duration-150 ease-out hover:bg-surface sm:rounded-2xl md:my-1 md:px-3',
        }

  return (
    // wrap-anywhere: a long word or URL from a user wraps instead of being cut off at 360px.
    <Card
      {...(cardProps as { href: string })}
      className={cn(
        'px-4 py-4.5 wrap-anywhere md:px-0 md:py-5.5',
        'className' in cardProps && cardProps.className,
      )}
      aria-labelledby={`post-${post.id}`}
    >
      {/* Why Explore shows it (specs/explore-v1): a card's, never the post's own page. */}
      {!detail && !preview && post.reason && <FeedReasonLine reason={post.reason} />}
      {/* The post's own page breathes more than a card, as Reddit's (specs/post-detail-refresh
          PD-17): more room between the header, the title, the paragraphs and the votes. */}
      <div className={cn('flex items-center gap-2.5', detail ? 'mb-3.5' : 'mb-2')}>
        {leading}
        <div className="min-w-0 flex-1">
          <CardByline
            author={post.author}
            community={post.community}
            publishedAt={post.publishedAt}
            edited={post.edited}
            titleId={`post-${post.id}`}
            canJoin={!preview && !post.deleted && post.community?.slug !== feedCommunity}
            // A preview leads nowhere: leaving would interrupt the post being written.
            linked={!preview}
            // A thought says so, as a poll does (specs/thoughts TH-06).
            badge={
              post.thought ? (
                <span className="inline-flex min-h-6 shrink-0 items-center gap-1.25 type-action font-extrabold text-muted-foreground uppercase">
                  <QuoteIcon aria-hidden className="size-3.5" />
                  {t('thought')}
                </span>
              ) : undefined
            }
          />
        </div>
        {menu && !preview && !post.deleted && (
          // Over the card's link, as the actions row (CardLink).
          <div className="relative -my-2">
            <FeatureMenu kind="post" id={post.id} label={tf('postMenu', { title: post.title })} />
          </div>
        )}
      </div>

      {/* Its tag, before the title as Reddit's flair (specs/drafts-tags DT-10): outside the
          heading, so the article keeps the title as its name. */}
      {!post.deleted && post.tag && <TagPill label={post.tag} className="mb-1.5" />}
      <Title
        id={`post-${post.id}`}
        // Focus target when the join button disappears (CF-14); not in the tab order.
        tabIndex={-1}
        className={cn(
          post.deleted
            ? 'type-post-title text-muted-foreground outline-none'
            : 'type-post-title outline-none',
          // A thought has no title: its heading names it for assistive tech and the keyboard, and
          // the quote below is what shows (specs/thoughts TH-06, TH-08).
          // Shown while its link has the keyboard's focus: a focus never goes unseen (WCAG 2.4.7).
          post.thought && !post.deleted && 'sr-only has-[:focus-visible]:not-sr-only',
        )}
      >
        {post.deleted ? (
          t('deleted')
        ) : post.thought ? (
          detail || preview ? (
            heading
          ) : (
            <Link href={post.path}>{heading}</Link>
          )
        ) : detail || preview ? (
          post.title
        ) : (
          // The way into the post's page (PC-17). pb-0.5 -mb-0.5: a 24px target (WCAG 2.5.8) on the
          // 22px line; only downwards, as the author's link above already reaches the title.
          <Link
            href={post.path}
            className="-mb-0.5 inline-block rounded-sm pb-0.5 outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
          >
            {post.title}
          </Link>
        )}
      </Title>

      {!post.deleted && post.body && (
        <div
          className={cn(
            'group/body',
            post.thought
              ? // A quote, as the prototype's thought: big quote marks, larger and in italics.
                // Room around it, as the prototype's: it reads as a quote, not a block of text.
                // Dark and a little heavier: a thin italic read too light. In a gray box, as the
                // glossary's example, without its rules (PO, 2026-10-26).
                cn(
                  'relative rounded-lg bg-surface pr-5 pl-14 font-medium text-foreground italic',
                  detail
                    ? 'my-5 py-5 text-[1.625rem] leading-snug'
                    : 'my-4 py-4 text-[1.3125rem] leading-relaxed',
                )
              : cn('type-post-body', detail ? 'mt-3' : 'mt-1.5'),
          )}
        >
          {post.thought && (
            // A typographic quote mark, light and thin, as the prototype's (not an icon).
            <span
              aria-hidden
              className={cn(
                // Raised to the top of the first line: the glyph sits low in its box (PO, 2026-10-26).
                'absolute left-5 leading-none font-extrabold text-faint not-italic select-none',
                detail ? 'top-1 text-[3rem]' : 'top-0.5 text-[2.5rem]',
              )}
            >
              “
            </span>
          )}
          {!detail && isLongBody(post.body) ? (
            <>
              <div className="line-clamp-6 group-has-[details[open]]/body:line-clamp-none">
                <PostMarkdown>{post.body}</PostMarkdown>
              </div>
              <details className="group/more mt-1">
                <summary className="inline-flex min-h-6 w-fit cursor-pointer list-none items-center rounded-sm type-action text-muted-foreground outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 [&::-webkit-details-marker]:hidden">
                  <span className="group-open/more:hidden">{t('seeMore')}</span>
                  <span className="hidden group-open/more:inline">{t('seeLess')}</span>
                </summary>
              </details>
            </>
          ) : (
            <PostMarkdown className={detail ? 'gap-4' : undefined}>{post.body}</PostMarkdown>
          )}
          {post.thought && post.author && (
            // Signed, as a quote: the name when there is one, else the @ (PO, 2026-10-26). The
            // byline above already says who for a screen reader.
            <p
              aria-hidden
              className={cn(
                'mt-2 font-normal text-muted-foreground not-italic',
                detail ? 'type-ui' : 'type-small',
              )}
            >
              —{' '}
              {liveAuthor(post.author)?.displayName ??
                liveAuthor(post.author)?.handle ??
                t('deletedAccount')}
            </p>
          )}
        </div>
      )}

      {post.media?.type === 'image' && (
        <div
          className={cn(
            'relative aspect-video overflow-hidden rounded-lg border bg-surface',
            detail ? 'mt-4' : 'mt-3',
          )}
        >
          {/* The same image, enlarged and blurred, fills what the whole one leaves empty, as
              Reddit (specs/image-fit IF-02). Same src and sizes: one download (IF-04). */}
          <PostImage
            src={post.media.url}
            alt=""
            aria-hidden
            fill
            sizes={IMAGE_SIZES}
            className="scale-110 object-cover blur-2xl brightness-90"
            unoptimized={post.media.url.endsWith('.svg')}
          />
          <PostImage
            src={post.media.url}
            // Its description (imageAlt), else the post's title (specs/backend-answer-1013 BA-04).
            alt={post.media.alt ?? post.title}
            fill
            sizes={IMAGE_SIZES}
            // Whole, never cropped (specs/image-fit IF-01).
            className="object-contain"
            // The detail's image is its largest paint (seo.md § Performance).
            priority={detail}
            // Local SVG mocks skip the optimizer; backend images get remotePatterns when they exist.
            unoptimized={post.media.url.endsWith('.svg')}
          />
        </div>
      )}
      {post.media?.type === 'link' && (
        <a
          href={post.media.url}
          target="_blank"
          rel="noopener noreferrer nofollow ugc"
          className="mt-3 flex w-fit max-w-full tap items-center gap-1.5 rounded-full bg-muted px-3 py-1.5 type-action text-muted-foreground hover:bg-muted-hover"
        >
          <span className="truncate">{post.media.domain}</span>
          <ArrowUpRightIcon aria-hidden className="size-3.5 shrink-0" />
          <span className="sr-only">{t('newTab')}</span>
        </a>
      )}

      {!preview && !post.deleted && (
        <RelatedPills related={post.related} className={detail ? 'mt-5' : 'mt-3'} />
      )}

      {preview && (
        // As the card will show them, at zero: nothing to press in a post not published yet.
        <div aria-hidden className="mt-3 flex items-center gap-3">
          <span className={CARD_ACTION}>
            <ArrowBigUpIcon className="size-4" />0
          </span>
          <span className={CARD_ACTION}>
            <MessageCircleIcon className="size-4" />0
          </span>
          <span className={CARD_ACTION}>
            <ForwardIcon className="size-4" />
            <span className="sr-only sm:not-sr-only">{t('share')}</span>
          </span>
        </div>
      )}
      {!preview && !post.deleted && (
        // Votes first, then comments, as Reddit (specs/feed-cards § 14). Share stays on the right in
        // mobile and joins the group from md.
        <div className={cn('flex flex-wrap items-center gap-3', detail ? 'mt-6' : 'mt-3')}>
          <VoteControl id={post.id} score={post.score} viewerVote={post.viewerVote} />
          {detail ? (
            <a href="#comments" className={CARD_ACTION}>
              {commentCount}
            </a>
          ) : (
            <CommentsToggle kind="post" id={post.id} seeAll={<SeeAllComments href={post.path} />}>
              {commentCount}
            </CommentsToggle>
          )}
          <span className="ml-auto md:ml-0">
            <ShareButton
              href={post.path}
              // The share window, with the image other apps will show (specs/share-menu).
              share={{ kind: 'post', text: post.title, preview: postImageRoute(post.id) }}
              className={cn(CARD_ACTION, 'min-w-8 justify-center')}
            >
              <ForwardIcon aria-hidden className="size-4" />
              {/* Its name in phones too, where only the icon shows. */}
              <span className="sr-only sm:not-sr-only">{t('share')}</span>
            </ShareButton>
          </span>
        </div>
      )}
    </Card>
  )
}
