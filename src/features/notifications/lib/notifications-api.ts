import 'server-only'
import { cache } from 'react'
import { z } from 'zod'
import { apiRequest, invalidInput, keepValidItems, type ApiResult } from '@/lib/api'
import {
  commentSideSchema,
  NOTIFICATION_TYPES,
  notificationPageSchema,
  notificationSchema,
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
  const items = await Promise.all(valid.map(async (raw) => toNotification(raw, await sideOf(raw))))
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
