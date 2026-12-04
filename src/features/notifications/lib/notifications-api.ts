import 'server-only'
import { cache } from 'react'
import { z } from 'zod'
import { apiRequest, invalidInput, keepValidItems, type ApiResult } from '@/lib/api'
import {
  commentSideSchema,
  NOTIFICATION_TYPES,
  notificationPageSchema,
  notificationSchema,
  postSchema,
  readAllSchema,
  unreadCountSchema,
  type RawNotification,
} from '@/lib/api/contract'
import type { NotificationFilter, NotificationPage } from '../notifications.types'
import { commentOf, toNotification, type Side } from './to-notification'

const PATH = '/api/v1/notifications'
const ENDPOINT = `GET ${PATH}`
const cursorSchema = z.string().regex(/^[A-Za-z0-9_\-=.:]{1,512}$/)

/** A type of a newer backend: expected, so ignored without a report (NC-08). */
function isKnown(item: unknown): boolean {
  const type = (item as { type?: unknown } | null)?.type
  return typeof type !== 'string' || NOTIFICATION_TYPES.has(type)
}

/**
 * Which side a thesis's argument is on, to open its tab (NC-12): the notification does not say it
 * (P-056). Asked only for those; if it fails, the thesis opens on its first tab.
 */
async function sideOf(raw: RawNotification): Promise<Side | null> {
  if (raw.target?.side) return raw.target.side
  const comment = commentOf(raw)
  if (comment?.parent.kind !== 'thesis') return null
  const result = await apiRequest({
    method: 'GET',
    path: '/api/v1/comments/:id',
    params: { id: comment.id },
    schema: commentSideSchema,
  })
  return result.ok ? result.data.side : null
}

const postTitleSchema = postSchema.pick({ type: true, title: true, body: true })

/** The post a notification leads to, when it does not bring its title (P-056). */
function postIdOf(raw: RawNotification): string | null {
  if (raw.target?.title) return null
  const comment = commentOf(raw)
  if (comment) return comment.parent.kind === 'post' ? comment.parent.id : null
  return raw.type === 'MENTION' && raw.payload.contentType === 'post' ? raw.payload.contentId : null
}

/**
 * The post's title, for its whole address (NC-12): /post/{id} alone redirects there, and a client
 * navigation loses the #comment on the way. Once per post; if it fails, /post/{id} still opens it.
 * A Thought has no title: its address comes from its text, as everywhere else.
 */
async function titleOf(id: string): Promise<string | null> {
  const result = await apiRequest({
    method: 'GET',
    path: '/api/v1/posts/:id',
    params: { id },
    schema: postTitleSchema,
  })
  if (!result.ok) return null
  return result.data.type === 'THOUGHT' ? result.data.body : result.data.title
}

/** The viewer's notifications, newest first, 20 at a time (E07). */
export async function getNotifications(
  filter: NotificationFilter,
  cursor?: string,
): Promise<ApiResult<NotificationPage>> {
  if (cursor !== undefined && !cursorSchema.safeParse(cursor).success) return invalidInput(ENDPOINT)
  const result = await apiRequest({
    method: 'GET',
    path: PATH,
    query: {
      ...(filter === 'unread' ? { unreadOnly: 'true' } : {}),
      ...(cursor ? { cursor } : {}),
    },
    schema: notificationPageSchema,
  })
  if (!result.ok) return result
  const valid = keepValidItems(result.data.items.filter(isKnown), notificationSchema, ENDPOINT)
  const titles = new Map<string, Promise<string | null>>()
  const titleFor = (postId: string) => {
    if (!titles.has(postId)) titles.set(postId, titleOf(postId))
    return titles.get(postId)!
  }
  const items = await Promise.all(
    valid.map(async (raw) => {
      const postId = postIdOf(raw)
      const [side, title] = await Promise.all([
        sideOf(raw),
        postId === null ? null : titleFor(postId),
      ])
      return toNotification(raw, side, title)
    }),
  )
  return { ok: true, data: { items, nextCursor: result.data.nextCursor } }
}

/** How many are unread, once per request: the two bells and the page ask for it. */
export const getUnreadCount = cache(async function getUnreadCount(): Promise<ApiResult<number>> {
  const result = await apiRequest({
    method: 'GET',
    path: '/api/v1/notifications/unread-count',
    schema: unreadCountSchema,
  })
  return result.ok ? { ok: true, data: result.data.count } : result
})

/** Idempotent. The userId always comes from the session (api-integration.md § userId explícito). */
export async function markReadAs(userId: string, id: string): Promise<ApiResult<null>> {
  const result = await apiRequest({
    method: 'PUT',
    path: '/api/v1/notifications/:id/read',
    params: { id },
    body: { userId },
    // Only that it answered for this one: the row already knows the rest.
    schema: z.object({ id: z.uuid() }),
  })
  return result.ok ? { ok: true, data: null } : result
}

export async function markAllReadAs(userId: string): Promise<ApiResult<null>> {
  const result = await apiRequest({
    method: 'PUT',
    path: '/api/v1/notifications/read-all',
    body: { userId },
    schema: readAllSchema,
  })
  return result.ok ? { ok: true, data: null } : result
}
