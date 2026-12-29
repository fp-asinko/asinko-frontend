'use server'

import { z } from 'zod'
import type { ActionResult } from '@/lib/result'
import { getViewer } from '@/lib/session'
import { getConversations, getRequests } from '../lib/messages-api'
import type { Conversation } from '../messages.types'

/**
 * The conversation with someone, from their profile's Message (DM-27): the one in the first page of
 * the inbox or of the requests (they may have written first), or null for a new one, created with its first message (design.md § 3). Nothing is created
 * here: an empty conversation would never show in the inbox.
 */
export async function findConversationWith(
  raw: unknown,
): Promise<ActionResult<Conversation | null>> {
  const userId = z.uuid().safeParse(raw)
  if (!userId.success) return { ok: false, error: 'api.errors.INVALID' }
  const viewer = await getViewer()
  if (!viewer) return { ok: false, error: 'api.errors.UNAUTHENTICATED' }
  const lists = await Promise.all([getConversations(viewer.id), getRequests(viewer.id)])
  const failed = lists.find((list) => !list.ok)
  if (failed && !failed.ok) return { ok: false, error: failed.errorKey }
  const items = lists.flatMap((list) => (list.ok ? list.data.items : []))
  const found = items.find((each) => each.other.id === userId.data) ?? null
  return { ok: true, data: found }
}
