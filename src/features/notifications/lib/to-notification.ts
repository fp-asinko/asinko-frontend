import type { RawNotification } from '@/lib/api/contract'
import { communityPath } from '@/lib/communities/paths'
import { allowedImageUrl } from '@/lib/images'
import { postPath } from '@/lib/posts/paths'
import { thesisPath } from '@/lib/theses/paths'
import type { NotificationItem, NotificationKind } from '../notifications.types'

export type Side = 'PRO' | 'CONTRA'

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
    return { id: contentId, parent: { kind: parentContentType, id: parentContentId } }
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

/**
 * Where it leads (NC-12). `side`: the tab of a thesis's argument. `postTitle`: the post's, asked
 * apart while the notification does not bring it (P-056).
 */
function hrefOf(raw: RawNotification, side: Side | null, postTitle: string | null): string | null {
  const title = raw.target?.title ?? postTitle
  const comment = commentOf(raw)
  if (comment) {
    const path = contentPath(comment.parent.kind, comment.parent.id, title)
    if (path === null) return null
    const contra = comment.parent.kind === 'thesis' && side === 'CONTRA'
    return `${path}${contra ? '?side=contra' : ''}#comment-${comment.id}`
  }
  switch (raw.type) {
    case 'MENTION':
      return raw.payload.contentType === 'comment'
        ? null
        : contentPath(raw.payload.contentType, raw.payload.contentId, title)
    case 'THESIS_UPDATE':
    case 'THESIS_RESOLVED':
      return thesisPath(raw.payload.thesisId)
    case 'PRICE_ALERT_TRIGGERED':
      return communityPath('asset', raw.payload.assetSymbol)
    default:
      return null
  }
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
    case 'THESIS_UPDATE':
      return 'thesisUpdate'
    case 'THESIS_RESOLVED':
      return RESOLVED[raw.payload.state]
    case 'PRICE_ALERT_TRIGGERED':
      return 'priceAlert'
  }
}

function usernameOf(raw: RawNotification): string | null {
  if (raw.type === 'COMMENT_REPLY' || raw.type === 'MENTION') return raw.payload.byUsername
  return raw.type === 'THESIS_UPDATE' ? raw.payload.authorUsername : null
}

/** A backend notification as its row shows it. What P-056 adds is optional: without it, less detail. */
export function toNotification(
  raw: RawNotification,
  side: Side | null,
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
    symbol: alert?.assetSymbol ?? raw.target?.assetSymbol ?? null,
    price: alert?.triggeredPrice ?? null,
    detail: raw.target?.excerpt ?? raw.target?.title ?? null,
    href: hrefOf(raw, side, postTitle),
    read: raw.readAt !== null,
    createdAt: raw.createdAt,
  }
}
