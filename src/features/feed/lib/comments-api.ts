import 'server-only'
import { cache } from 'react'
import { apiRequest, keepValidItems, type ApiResult } from '@/lib/api'
import {
  commentAdSchema,
  commentListSchema,
  createdCommentSchema,
  type RawComment,
} from '@/lib/api/contract'
import type { AdItem, CommentNode, CommentPreview, CommentTarget } from '../feed.types'
import type { CreateCommentInput } from '../schemas/comment.schema'
import type { CommentSort } from '../schemas/comments-query.schema'
import type { CommentsTarget } from '../schemas/comments-preview.schema'
import { toAdItem, toAuthor } from './mappers'
import { communityPath } from '@/lib/communities/paths'
import { allowedImageUrl } from '@/lib/images'

/** How many comments the card shows (H-28, as the prototype). */
export const PREVIEW_SIZE = 3

/**
 * How many top-level comments to ask for (P-007): the backend's limit counts deleted ones, which
 * the card skips, so twice the preview leaves room for them (Q2 of specs/backend-contract).
 */
export const PREVIEW_FETCH = 6

const PREVIEW_QUERY = { limit: String(PREVIEW_FETCH), replies: 'false' }

function toCommentPreview(comment: RawComment): CommentPreview {
  return {
    id: comment.id,
    author: {
      username: comment.author.username,
      path: communityPath('user', comment.author.username),
      handle: `@${comment.author.username}`,
      avatarUrl: allowedImageUrl(comment.author.avatarUrl),
      accuracyRate: comment.author.accuracyRate ?? null,
    },
    body: comment.body,
    createdAt: comment.createdAt,
  }
}

/**
 * The first top-level comments of a post or poll, without replies or deleted ones (H-28). Asks
 * only for the top level (P-007); the filter and the slice stay, so an older backend that ignores
 * the parameters gives the same result.
 */
export async function getCommentsPreview(
  target: CommentsTarget,
): Promise<ApiResult<CommentPreview[]>> {
  const result = await apiRequest(
    target.kind === 'post'
      ? {
          method: 'GET',
          path: '/api/v1/posts/:id/comments',
          params: { id: target.id },
          query: PREVIEW_QUERY,
          schema: commentListSchema,
        }
      : {
          method: 'GET',
          path: '/api/v1/polls/:id/comments',
          params: { id: target.id },
          query: PREVIEW_QUERY,
          schema: commentListSchema,
        },
  )
  if (!result.ok) return result
  const comments = result.data.items
    .filter((comment) => comment.parentCommentId === null && !comment.deleted)
    .slice(0, PREVIEW_SIZE)
    .map(toCommentPreview)
  return { ok: true, data: comments }
}

/**
 * A comment of the detail with its replies. A deleted comment stays only while it holds replies
 * (as Reddit: "[deleted]" over the thread); without them, it goes.
 */
function toCommentNode(comment: RawComment): CommentNode | null {
  const replies = comment.replies.flatMap((reply) => toCommentNode(reply) ?? [])
  if (comment.deleted && replies.length === 0) return null
  return {
    id: comment.id,
    author: comment.deleted ? null : toAuthor(comment.author),
    body: comment.deleted ? '' : comment.body,
    createdAt: comment.createdAt,
    edited: comment.editedAt !== null,
    deleted: comment.deleted,
    score: comment.score,
    viewerVote: comment.viewerVote,
    replies,
  }
}

/**
 * Every comment of a post, nested (PC-14), in the order asked (P-014, specs/post-detail-refresh
 * PD-03): the backend sorts every level (`best` is Wilson's lower bound, backend 2026-12-23).
 * Without an order, the backend's default (`top`); the pages always send one. Cached per request: the ad under the post and the comments come from the same answer (specs/ads AD-04).
 */
export function getCommentTree(target: CommentTarget, sort?: CommentSort) {
  // Primitives, so React's cache finds the same request (the page and its ad ask it twice).
  return commentTree(target.kind, target.id, target.kind === 'thesis' ? target.side : null, sort)
}

/** The path of a target's comments (E05): a thesis's, a poll's or a post's. */
function commentsPath(kind: CommentTarget['kind']) {
  return kind === 'thesis'
    ? '/api/v1/theses/:id/comments'
    : kind === 'poll'
      ? '/api/v1/polls/:id/comments'
      : '/api/v1/posts/:id/comments'
}

const commentTree = cache(async function commentTree(
  kind: CommentTarget['kind'],
  id: string,
  side: 'PRO' | 'CONTRA' | null,
  sort: CommentSort | undefined,
): Promise<ApiResult<{ comments: CommentNode[]; postAd: AdItem | null }>> {
  const query: Record<string, string> = {}
  if (sort) query.sort = sort
  // A thesis's side only (specs/thesis-arguments TA-02).
  if (side) query.side = side
  const result = await apiRequest({
    method: 'GET',
    path: commentsPath(kind),
    params: { id },
    query: Object.keys(query).length ? query : undefined,
    schema: commentListSchema,
  })
  if (!result.ok) return result
  const comments = result.data.items.flatMap((comment) => toCommentNode(comment) ?? [])
  // Its ads, where the backend puts them (P-031, specs/ads AD-04): a malformed one is left out and
  // reported, not the comments (AD-08); one with a link that is not http(s) too (AD-06).
  const ads = keepValidItems(result.data.ads ?? [], commentAdSchema, `GET ${commentsPath(kind)}`)
    .map(({ afterCommentId, ad }) => ({ afterCommentId, ad: toAdItem(ad) }))
    .filter((each): each is { afterCommentId: string | null; ad: AdItem } => each.ad !== null)
  const after = new Map(
    ads.flatMap((each) => (each.afterCommentId ? [[each.afterCommentId, each.ad]] : [])),
  )
  return {
    ok: true,
    data: {
      comments: withCommentAds(comments, after),
      postAd: ads.find((each) => each.afterCommentId === null)?.ad ?? null,
    },
  }
})

/** Each ad hung on the comment it goes after; an ad for a comment that is not there is left out. */
function withCommentAds(
  comments: readonly CommentNode[],
  after: ReadonlyMap<string, AdItem>,
): CommentNode[] {
  if (after.size === 0) return [...comments]
  return comments.map((comment) => {
    const ad = after.get(comment.id)
    return { ...comment, replies: withCommentAds(comment.replies, after), ...(ad && { ad }) }
  })
}

/**
 * The comments of a post or a poll that contain a text (P-014, PD-05; a poll's, specs/poll-create
 * PL-17): any level, in a flat list, the best match first, without replies. The text comes
 * validated (commentsQuerySchema).
 */
export async function searchComments(
  target: { kind: 'post' | 'poll'; id: string },
  q: string,
): Promise<ApiResult<CommentNode[]>> {
  const result = await apiRequest({
    method: 'GET',
    path: commentsPath(target.kind),
    params: { id: target.id },
    query: { q },
    schema: commentListSchema,
  })
  if (!result.ok) return result
  const found = result.data.items
    .filter((comment) => !comment.deleted)
    .map((comment) => toCommentNode({ ...comment, replies: [] }))
  return { ok: true, data: found.filter((node) => node !== null) }
}

/**
 * Comments a post, a poll or a thesis, or replies to a comment (PC-15). A thesis's goes with its
 * side, the target's (specs/thesis-arguments TA-05). The userId always comes from the server
 * session, never from the client (api-integration.md § userId explícito).
 */
export async function createCommentAs(
  userId: string,
  { target, parentCommentId, body }: CreateCommentInput,
): Promise<ApiResult<{ id: string }>> {
  const result = await apiRequest({
    method: 'POST',
    path: commentsPath(target.kind),
    params: { id: target.id },
    body: {
      userId,
      body,
      parentCommentId,
      ...(target.kind === 'thesis' && { side: target.side }),
    },
    schema: createdCommentSchema,
  })
  return result.ok ? { ok: true, data: { id: result.data.id } } : result
}
