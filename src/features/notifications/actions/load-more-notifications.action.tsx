'use server'

import type { ReactNode } from 'react'
import { setRequestLocale } from 'next-intl/server'
import { z } from 'zod'
import { routing } from '@/i18n/routing'
import type { ActionResult } from '@/lib/result'
import { getViewer } from '@/lib/session'
import { NotificationRows } from '../components/notification-rows'
import { getNotifications } from '../lib/notifications-api'

const inputSchema = z.object({
  filter: z.enum(['all', 'unread']),
  cursor: z.string().min(1).max(512),
  locale: z.enum(routing.locales),
})

/** The next page of the viewer's notifications, already rendered on the server (NC-05). */
export async function loadMoreNotifications(
  raw: unknown,
): Promise<ActionResult<{ items: ReactNode; count: number; nextCursor: string | null }>> {
  const parsed = inputSchema.safeParse(raw)
  if (!parsed.success) return { ok: false, error: 'api.errors.INVALID' }
  if (!(await getViewer())) return { ok: false, error: 'api.errors.UNAUTHENTICATED' }

  const { filter, cursor, locale } = parsed.data
  setRequestLocale(locale)
  const result = await getNotifications(filter, cursor)
  if (!result.ok) return { ok: false, error: result.errorKey }
  const { items, nextCursor } = result.data
  return {
    ok: true,
    data: { items: <NotificationRows items={items} />, count: items.length, nextCursor },
  }
}
