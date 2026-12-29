'use server'

import { z } from 'zod'
import type { ActionResult } from '@/lib/result'
import { getViewer } from '@/lib/session'
import { getConversations, getRequests } from '../lib/messages-api'
import type { ConversationPage } from '../messages.types'

const cursorSchema = z.string().max(512).optional()

async function load(
  list: typeof getConversations,
  raw: unknown,
): Promise<ActionResult<ConversationPage>> {
  const cursor = cursorSchema.safeParse(raw)
  if (!cursor.success) return { ok: false, error: 'api.errors.INVALID' }
  const viewer = await getViewer()
  if (!viewer) return { ok: false, error: 'api.errors.UNAUTHENTICATED' }
  const result = await list(viewer.id, cursor.data)
  return result.ok ? result : { ok: false, error: result.errorKey }
}

/** A page of the inbox (DM-08): the cursor of the previous page, or none. */
export async function loadInbox(cursor?: unknown): Promise<ActionResult<ConversationPage>> {
  return load(getConversations, cursor)
}

/** A page of the requests received (DM-10). */
export async function loadRequests(cursor?: unknown): Promise<ActionResult<ConversationPage>> {
  return load(getRequests, cursor)
}
