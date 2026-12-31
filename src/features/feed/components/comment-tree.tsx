import { ArrowBigDownIcon, ArrowBigUpIcon, ForwardIcon, MessageCircleIcon } from 'lucide-react'
import { useFormatter, useNow, useTranslations } from 'next-intl'
import { ShareButton } from '@/components/molecules/share-button'
import { UserAvatar } from '@/components/molecules/user-avatar'
import { Link } from '@/i18n/navigation'
import { previewProps } from '@/lib/communities/preview'
import { cn } from '@/lib/utils'
import { liveAuthor } from '../lib/authors'
import type { CommentNode, CommentTarget } from '../feed.types'
import { FOLD_DEPTH } from '../lib/comment-fold'
import { CommentAnchor } from './comment-anchor'
import { CommentAd } from './comment-ad'
import { CollapseButton, CommentFold, RepliesFold } from './comment-fold'
import { COMMENT_ACTION } from './comment-action'
import { CommentReply } from './comment-reply'
import { PendingThreadComments } from './pending-thread-comments'
import { PostMarkdown } from './post-markdown'
import { VoteControl } from './vote-control'

/** A comment's element id: its link's fragment (#comment-1, specs/comment-threads CT-12). */
const elementId = (id: string) => `comment-${id}`

function countReplies(comment: CommentNode): number {
  return comment.replies.reduce((total, reply) => total + 1 + countReplies(reply), 0)
}

/** The element ids of the replies, depth first, the first one first. */
function replyIds(comment: CommentNode): string[] {
  return comment.replies.flatMap((reply) => [elementId(reply.id), ...replyIds(reply)])
}

/** A reply hangs from its parent's line, with an elbow into its avatar (CT-05). */
const REPLY = 'thread-item thread-child thread-elbow'

/**
 * The actions row of a comment on its way, greyed out and with the real one's sizes (CommentReply,
 * VoteControl's plain): when it is in, nothing moves. Nothing to press yet.
 */
function PendingActions() {
  const t = useTranslations('comments')
  const action = cn(COMMENT_ACTION, 'pointer-events-none')
  return (
    <div aria-hidden className="flex items-center gap-1 opacity-50">
      <span className="inline-flex h-8 items-center type-meta text-muted-foreground">
        <span className="flex size-8 items-center justify-center">
          <ArrowBigUpIcon className="size-4" />
        </span>
        <span className="min-w-6 px-1 text-center font-bold tabular-nums">0</span>
        <span className="flex size-8 items-center justify-center">
          <ArrowBigDownIcon className="size-4" />
        </span>
      </span>
      <span className={action}>
        <MessageCircleIcon />
        {t('reply')}
      </span>
      <span className={action}>
        <ForwardIcon />
        {t('share')}
      </span>
    </div>
  )
}

/**
 * The comments of a post's page, wired as Reddit's (specs/comment-threads): each reply joins its
 * parent's line with an elbow, and each thread closes from its line (CommentFold). A Server
 * Component: the Markdown never reaches the browser. Comments being sent show at the end of their
 * level (PendingComments). --av is the avatar column: 24px, 32px from sm (Q3).
 */
export function CommentTree({
  target,
  comments,
}: {
  /** Where its replies go: a post, or a thesis's side (specs/thesis-arguments § 2). */
  target: CommentTarget
  comments: CommentNode[]
}) {
  return (
    <>
      <ul className="flex flex-col gap-4 [--av:1.5rem] empty:hidden sm:[--av:2rem]">
        {comments.map((comment) => (
          <CommentItem key={comment.id} target={target} comment={comment} depth={0} />
        ))}
        <PendingThreadComments
          parentId={null}
          itemClassName="thread-item"
          actions={<PendingActions />}
        />
      </ul>
      {/* The room a closed thread leaves at the bottom of the page (CommentFold, CT-16). */}
      <div aria-hidden className="h-(--thread-slack,0px)" />
      <CommentAnchor />
    </>
  )
}

function CommentItem({
  target,
  comment,
  depth,
}: {
  target: CommentTarget
  comment: CommentNode
  depth: number
}) {
  const t = useTranslations('postDetail')
  const tc = useTranslations('feed.card')
  const tcomments = useTranslations('comments')
  const format = useFormatter()
  const now = useNow()
  const id = elementId(comment.id)
  const person = liveAuthor(comment.author)
  // A deleted comment says [deleted]; one by a deleted account, "Deleted account" (BR-02).
  const handle = person?.handle ?? (comment.author?.deleted ? tc('deletedAccount') : tc('deleted'))
  const replies = comment.replies.map((reply) => (
    <CommentItem key={reply.id} target={target} comment={reply} depth={depth + 1} />
  ))
  const fold = depth + 1 === FOLD_DEPTH && comment.replies.length > 0

  const avatar = person ? (
    <UserAvatar
      name={person.username}
      imageUrl={person.avatarUrl}
      size="sm"
      className="size-(--av)"
    />
  ) : (
    <span aria-hidden className="size-(--av) rounded-full bg-muted" />
  )

  const meta = (
    <p className="flex min-w-0 flex-wrap items-center gap-x-1 type-meta text-muted-foreground">
      {comment.author?.deleted && (
        <>
          <span className="min-w-0 truncate font-bold text-foreground">{handle}</span>
          <span aria-hidden>•</span>
        </>
      )}
      {person && (
        <>
          {/* py-1 -my-1: a 24px target (WCAG 2.5.8) on the 18px line, without moving it. */}
          <Link
            href={person.path}
            // Its hover card (specs/mention-preview MP-01).
            {...previewProps('user', person.username)}
            className="-my-1 inline-block max-w-full min-w-0 truncate py-1 font-bold text-foreground hover:underline"
          >
            {person.handle}
          </Link>
          <span aria-hidden>•</span>
        </>
      )}
      <time dateTime={comment.createdAt}>
        {format.relativeTime(new Date(comment.createdAt), now)}
      </time>
      {comment.edited && (
        <>
          <span aria-hidden>•</span>
          <span>{tc('edited')}</span>
        </>
      )}
    </p>
  )

  const body = comment.deleted ? (
    <div className="relative mt-1 flex min-h-8 items-center pl-2">
      <CollapseButton />
      <p className="type-comment text-muted-foreground">{tc('deleted')}</p>
    </div>
  ) : (
    <>
      <div className="mt-1 pb-1 pl-2 type-comment wrap-anywhere">
        <PostMarkdown>{comment.body}</PostMarkdown>
      </div>
      <CommentReply
        target={target}
        commentId={comment.id}
        lead={<CollapseButton />}
        actions={
          <ShareButton
            href={`#${id}`}
            share={{ kind: 'comment', text: tcomments('shareText', { handle }) }}
            className={COMMENT_ACTION}
          >
            <ForwardIcon aria-hidden />
            {tcomments('share')}
          </ShareButton>
        }
      >
        <VoteControl
          kind="comment"
          id={comment.id}
          size="plain"
          score={comment.score}
          viewerVote={comment.viewerVote}
        />
      </CommentReply>
      {/* The ad the backend put after this comment, before its replies (specs/ads AD-04). */}
      {comment.ad && (
        <div className="mt-4">
          <CommentAd ad={comment.ad} />
        </div>
      )}
    </>
  )

  return (
    <li
      id={id}
      // Focused when opened from its link (CommentAnchor), not in the tab order.
      tabIndex={-1}
      className={cn(
        depth === 0 ? 'thread-item' : REPLY,
        // Focused from the keyboard (opening "N more replies", a shared link): a visible ring.
        'rounded-md outline-none focus-visible:ring-3 focus-visible:ring-ring/50 data-flash:animate-comment-flash',
      )}
    >
      <CommentFold
        handle={handle}
        avatar={avatar}
        meta={meta}
        body={body}
        replies={
          <>
            {fold ? (
              <RepliesFold
                label={t('moreReplies', { count: countReplies(comment) })}
                ids={replyIds(comment)}
              >
                {replies}
              </RepliesFold>
            ) : (
              replies
            )}
            <PendingThreadComments
              parentId={comment.id}
              itemClassName={REPLY}
              actions={<PendingActions />}
            />
          </>
        }
      />
    </li>
  )
}
