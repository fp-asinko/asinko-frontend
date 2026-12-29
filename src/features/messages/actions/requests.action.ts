'use server'

import { z } from 'zod'
import type { ActionResult } from '@/lib/result'
import { getViewer } from '@/lib/session'
import { acceptRequest, blockUser, declineRequest } from '../lib/messages-api'
import type { Conversation } from '../messages.types'

const idSchema = z.uuid()

/** Accept and follow back (DM-23). */
export async function acceptMessageRequest(raw: unknown): Promise<ActionResult<Conversation>> {
  const id = idSchema.safeParse(raw)
  if (!id.success) return { ok: false, error: 'api.errors.INVALID' }
  const viewer = await getViewer()
  if (!viewer) return { ok: false, error: 'api.errors.UNAUTHENTICATED' }
  const result = await acceptRequest(viewer.id, id.data)
  return result.ok ? result : { ok: false, error: result.errorKey }
}

/** Decline, silently for the sender (DM-24). */
export async function declineMessageRequest(raw: unknown): Promise<ActionResult<null>> {
  const id = idSchema.safeParse(raw)
  if (!id.success) return { ok: false, error: 'api.errors.INVALID' }
  const viewer = await getViewer()
  if (!viewer) return { ok: false, error: 'api.errors.UNAUTHENTICATED' }
  const result = await declineRequest(viewer.id, id.data)
  return result.ok ? result : { ok: false, error: result.errorKey }
}

/** Block from a conversation or a request (DM-28). */
export async function blockFromMessages(raw: unknown): Promise<ActionResult<null>> {
  const id = idSchema.safeParse(raw)
  if (!id.success) return { ok: false, error: 'api.errors.INVALID' }
  const viewer = await getViewer()
  if (!viewer) return { ok: false, error: 'api.errors.UNAUTHENTICATED' }
  if (id.data === viewer.id) return { ok: false, error: 'api.errors.INVALID' }
  const result = await blockUser(viewer.id, id.data)
  return result.ok ? result : { ok: false, error: result.errorKey }
}
