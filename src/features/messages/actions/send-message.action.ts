'use server'

import { z } from 'zod'
import type { ActionResult } from '@/lib/result'
import { getViewer } from '@/lib/session'
import { openConversation, sendMessage } from '../lib/messages-api'
import type { Conversation, Message } from '../messages.types'
import { messageBodySchema } from '../schemas/message.schema'

const inputSchema = z.union([
  z.object({ conversationId: z.uuid(), body: messageBodySchema }),
  // The first message of a new conversation (DM-27): it is created here, so the inbox never
  // lists an empty one.
  z.object({ targetUserId: z.uuid(), body: messageBodySchema }),
])

/**
 * Sends a message (DM-18, DM-19). With `targetUserId`, it opens the conversation first and gives it
 * back: the backend returns the one that existed, if any, so it is never duplicated.
 */
export async function sendDirectMessage(
  raw: unknown,
): Promise<ActionResult<{ message: Message; conversation: Conversation | null }>> {
  const input = inputSchema.safeParse(raw)
  if (!input.success) return { ok: false, error: 'api.errors.INVALID' }
  const viewer = await getViewer()
  if (!viewer) return { ok: false, error: 'api.errors.UNAUTHENTICATED' }

  let conversation: Conversation | null = null
  let id: string
  if ('conversationId' in input.data) {
    id = input.data.conversationId
  } else {
    const opened = await openConversation(viewer.id, input.data.targetUserId)
    if (!opened.ok) return { ok: false, error: opened.errorKey }
    conversation = opened.data
    id = opened.data.id
  }
  const sent = await sendMessage(viewer.id, id, input.data.body)
  if (!sent.ok) return { ok: false, error: sent.errorKey }
  return { ok: true, data: { message: sent.data, conversation } }
}
