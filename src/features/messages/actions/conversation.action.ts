'use server'

import { z } from 'zod'
import type { ActionResult } from '@/lib/result'
import { getViewer } from '@/lib/session'
import { getConversation, getMessages, markRead } from '../lib/messages-api'
import type { Conversation, MessagePage } from '../messages.types'

const idSchema = z.uuid()
const pageSchema = z.object({ id: z.uuid(), cursor: z.string().max(512).optional() })

/** A conversation and its last 50 messages, to open it (DM-12, DM-13). */
export async function loadConversation(
  raw: unknown,
): Promise<ActionResult<{ conversation: Conversation; page: MessagePage }>> {
  const id = idSchema.safeParse(raw)
  if (!id.success) return { ok: false, error: 'api.errors.INVALID' }
  const viewer = await getViewer()
  if (!viewer) return { ok: false, error: 'api.errors.UNAUTHENTICATED' }
  const [conversation, page] = await Promise.all([
    getConversation(viewer.id, id.data),
    getMessages(viewer.id, id.data),
  ])
  if (!conversation.ok) return { ok: false, error: conversation.errorKey }
  if (!page.ok) return { ok: false, error: page.errorKey }
  return { ok: true, data: { conversation: conversation.data, page: page.data } }
}

/** A page of messages: the older ones with a cursor (DM-13), the newest without one (DM-15). */
export async function loadMessages(raw: unknown): Promise<ActionResult<MessagePage>> {
  const input = pageSchema.safeParse(raw)
  if (!input.success) return { ok: false, error: 'api.errors.INVALID' }
  const viewer = await getViewer()
  if (!viewer) return { ok: false, error: 'api.errors.UNAUTHENTICATED' }
  const result = await getMessages(viewer.id, input.data.id, input.data.cursor)
  return result.ok ? result : { ok: false, error: result.errorKey }
}

/** Opening or reading what arrived marks it read (DM-14). */
export async function markConversationRead(raw: unknown): Promise<ActionResult<null>> {
  const id = idSchema.safeParse(raw)
  if (!id.success) return { ok: false, error: 'api.errors.INVALID' }
  if (!(await getViewer())) return { ok: false, error: 'api.errors.UNAUTHENTICATED' }
  const result = await markRead(id.data)
  return result.ok ? result : { ok: false, error: result.errorKey }
}
