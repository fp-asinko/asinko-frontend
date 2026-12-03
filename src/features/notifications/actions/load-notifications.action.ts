'use server'

import { z } from 'zod'
import type { ActionResult } from '@/lib/result'
import { getViewer } from '@/lib/session'
import { getNotifications } from '../lib/notifications-api'
import type { NotificationPage } from '../notifications.types'

const inputSchema = z.object({
  filter: z.enum(['all', 'unread']),
  /** Without it, the first page. */
  cursor: z.string().min(1).max(512).optional(),
})

/**
 * A page of the viewer's notifications for the panel (specs/notifications-center NC-05): the first
 * when it opens, then the next ones. Data, not rendered rows: the rows' link is a client component
 * no page brings, and Next cannot send one the browser has not loaded. Only what a row shows.
 */
export async function loadNotifications(raw: unknown): Promise<ActionResult<NotificationPage>> {
  const parsed = inputSchema.safeParse(raw)
  if (!parsed.success) return { ok: false, error: 'api.errors.INVALID' }
  if (!(await getViewer())) return { ok: false, error: 'api.errors.UNAUTHENTICATED' }
  const result = await getNotifications(parsed.data.filter, parsed.data.cursor)
  return result.ok ? result : { ok: false, error: result.errorKey }
}
