'use server'

import { z } from 'zod'
import type { ActionResult } from '@/lib/result'
import { getViewer } from '@/lib/session'
import type { MessagesTarget } from '@/lib/messages/messages-store'
import { getFollowing } from '../lib/messages-api'
import { cleanQuery } from '../lib/match-person'

/** With a query, how many pages are read at most: 200 people (specs/message-compose NM-08). */
export const FOLLOWING_PAGES_MAX = 10

export type FollowingResult = {
  items: MessagesTarget[]
  nextCursor: string | null
  /** Pages were left unread after the last one: there may be more (NM-08). */
  more: boolean
}

const inputSchema = z.object({
  q: z.string().max(200).optional(),
  cursor: z.string().max(512).optional(),
})

/**
 * The people you follow, for "New message" (DNM-3). Without a query, one page and its cursor, as
 * the inbox. With one, the pages while there are more, up to 10, and everyone who matches: walking
 * here saves round trips from the browser, and with P-081 it is almost always one request.
 */
export async function loadFollowing(raw: unknown): Promise<ActionResult<FollowingResult>> {
  const input = inputSchema.safeParse(raw ?? {})
  if (!input.success) return { ok: false, error: 'api.errors.INVALID' }
  const viewer = await getViewer()
  if (!viewer) return { ok: false, error: 'api.errors.UNAUTHENTICATED' }
  const q = cleanQuery(input.data.q ?? '')

  if (!q) {
    const page = await getFollowing(viewer.id, { cursor: input.data.cursor })
    if (!page.ok) return { ok: false, error: page.errorKey }
    return { ok: true, data: { ...page.data, more: false } }
  }

  const items: MessagesTarget[] = []
  let cursor: string | undefined
  for (let read = 0; read < FOLLOWING_PAGES_MAX; read += 1) {
    const page = await getFollowing(viewer.id, { q, cursor })
    if (!page.ok) return { ok: false, error: page.errorKey }
    items.push(...page.data.items)
    if (!page.data.nextCursor) return { ok: true, data: { items, nextCursor: null, more: false } }
    cursor = page.data.nextCursor
  }
  return { ok: true, data: { items, nextCursor: null, more: true } }
}
