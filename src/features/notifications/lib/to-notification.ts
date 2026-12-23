import type { RawNotification } from '@/lib/api/contract'
import { communityPath } from '@/lib/communities/paths'
import { allowedImageUrl } from '@/lib/images'
import { postPath } from '@/lib/posts/paths'
import { thesisPath } from '@/lib/theses/paths'
import type { NotificationItem, NotificationKind } from '../notifications.types'

type ContentKind = 'post' | 'poll' | 'thesis'

/** The comment a notification is about, and what it is under; null when it is not about one. */
export function commentOf(
  raw: RawNotification,
): { id: string; parent: { kind: ContentKind; id: string } } | null {
  if (raw.type === 'COMMENT_REPLY') {
    const { commentId, parentContentType, parentContentId } = raw.payload
    return { id: commentId, parent: { kind: parentContentType, id: parentContentId } }
  }
  if (raw.type === 'MENTION' && raw.payload.contentType === 'comment') {
    const { contentId, parentContentType, parentContentId } = raw.payload
    if (parentContentType && parentContentId) {
      return { id: contentId, parent: { kind: parentContentType, id: parentContentId } }
    }
    // E07 of 2026-12-23 sends neither (specs/backend-answer-1223 BA-08): the target is the parent.
    return raw.target
      ? { id: contentId, parent: { kind: raw.target.kind, id: raw.target.id } }
      : null
  }
  // A milestone's payload does not say what the comment is under: its target does.
  if (raw.type === 'CONTENT_MILESTONE' && raw.payload.commentId && raw.target) {
    return {
      id: raw.payload.commentId,
      parent: { kind: raw.target.kind, id: raw.payload.contentId },
    }
  }
  return null
}

/**
 * A poll has no page (Q5). Without its title, /post/{id} redirects to the post's whole address: on
 * a hard load only, since a client navigation loses the #comment on the way (hence the title).
 */
function contentPath(kind: ContentKind, id: string, title: string | null): string | null {
  if (kind === 'poll') return null
  if (kind === 'thesis') return thesisPath(id)
  return title === null ? `/post/${id}` : postPath(id, title)
}

/** Types that lead to a content: without their target (it was deleted), they lead nowhere. */
const ABOUT_CONTENT = new Set<RawNotification['type']>([
  'COMMENT_REPLY',
  'MENTION',
  'THESIS_RESOLVED',
  'CONTENT_MILESTONE',
  'THESIS_VOTE',
])

/**
 * Where it leads (NC-12, BN-03). `postTitle`: a Thought's, asked apart since it has none (its
 * address comes from its text).
 */
function hrefOf(raw: RawNotification, username: string | null, postTitle: string | null) {
  if (ABOUT_CONTENT.has(raw.type) && raw.target === null) return null
  const title = raw.target?.title ?? postTitle
  const comment = commentOf(raw)
  if (comment) {
    const path = contentPath(comment.parent.kind, comment.parent.id, title)
    if (path === null) return null
    const contra = comment.parent.kind === 'thesis' && raw.target?.side === 'CONTRA'
    return `${path}${contra ? '?side=contra' : ''}#comment-${comment.id}`
  }
  switch (raw.type) {
    case 'MENTION':
      return raw.payload.contentType === 'comment'
        ? null
        : contentPath(raw.payload.contentType, raw.payload.contentId, title)
    case 'CONTENT_MILESTONE':
      return raw.payload.contentType === 'comment'
        ? null
        : contentPath(raw.payload.contentType, raw.payload.contentId, title)
    case 'THESIS_RESOLVED':
      return thesisPath(raw.payload.thesisId)
    case 'THESIS_VOTE':
      return thesisPath(raw.payload.contentId)
    case 'PRICE_ALERT_TRIGGERED':
      return communityPath('asset', raw.payload.assetSymbol)
    case 'NEW_FOLLOWER':
      return username === null ? null : communityPath('user', username)
    default:
      return null
  }
}

const METRIC = { UPVOTES: 'upvotes', POLL_VOTES: 'pollVotes', VOTES: 'votes' } as const

/** A step reached: a milestone's, or a thesis's votes (specs/backend-answer-1217), read the same. */
function milestoneOf(raw: RawNotification): NotificationItem['milestone'] {
  if (raw.type !== 'CONTENT_MILESTONE' && raw.type !== 'THESIS_VOTE') return null
  const { threshold, metric, contentType } = raw.payload
  return { threshold, metric: METRIC[metric], on: contentType }
}

const RESOLVED = {
  CORRECT: 'thesisCorrect',
  INCORRECT: 'thesisIncorrect',
  DISPUTED: 'thesisDisputed',
  CANCELLED: 'thesisCancelled',
} as const

function kindOf(raw: RawNotification): NotificationKind {
  switch (raw.type) {
    case 'COMMENT_REPLY':
      return 'reply'
    case 'MENTION':
      if (raw.payload.contentType === 'comment') return 'mentionComment'
      return raw.payload.contentType === 'thesis' ? 'mentionThesis' : 'mention'
    case 'THESIS_RESOLVED':
      return RESOLVED[raw.payload.state]
    case 'PRICE_ALERT_TRIGGERED':
      return 'priceAlert'
    case 'NEW_FOLLOWER':
      return 'newFollower'
    case 'CONTENT_MILESTONE':
      return 'milestone'
    case 'THESIS_VOTE':
      return 'thesisVote'
  }
}

/** Who did it when the backend has no actor for it: a deleted account keeps its name in the payload. */
function usernameOf(raw: RawNotification): string | null {
  if (raw.type === 'COMMENT_REPLY' || raw.type === 'MENTION') return raw.payload.byUsername
  return raw.type === 'NEW_FOLLOWER' ? raw.payload.followerUsername : null
}

/** A backend notification as its row shows it (P-056, A2). */
export function toNotification(
  raw: RawNotification,
  postTitle: string | null = null,
): NotificationItem {
  const username = raw.actor?.username ?? usernameOf(raw)
  const alert = raw.type === 'PRICE_ALERT_TRIGGERED' ? raw.payload : null
  return {
    id: raw.id,
    kind: kindOf(raw),
    actor:
      username === null
        ? null
        : { username, avatarUrl: allowedImageUrl(raw.actor?.avatarUrl ?? null) },
    // The others, newest first, after the one in the photo: at most two names (BN-06).
    others: raw.actors
      .map((each) => each.username)
      .filter((each) => each !== username)
      .slice(0, 2),
    count: raw.count,
    symbol: alert?.assetSymbol ?? raw.target?.assetSymbol ?? null,
    price: alert?.triggeredPrice ?? null,
    milestone: milestoneOf(raw),
    detail: raw.target?.excerpt ?? raw.target?.title ?? null,
    href: hrefOf(raw, username, postTitle),
    read: raw.readAt !== null,
    at: raw.updatedAt,
  }
}
