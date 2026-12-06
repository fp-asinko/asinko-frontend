'use server'

import { z } from 'zod'
import type { ActionResult } from '@/lib/result'
import { getViewer } from '@/lib/session'
import { savePreference } from '../lib/preferences-api'
import { PREFERENCE_TYPES, type Preferences } from '../notifications.types'

const inputSchema = z.object({ type: z.enum(PREFERENCE_TYPES), inApp: z.boolean() })

/**
 * Turns one type on or off when its switch is touched (NS-07, NS-10). Answers what the backend
 * saved, so the panel shows that and not what it asked for.
 */
export async function setPreference(raw: unknown): Promise<ActionResult<Preferences>> {
  const input = inputSchema.safeParse(raw)
  if (!input.success) return { ok: false, error: 'api.errors.INVALID' }
  const viewer = await getViewer()
  if (!viewer) return { ok: false, error: 'api.errors.UNAUTHENTICATED' }
  const result = await savePreference(viewer.id, input.data.type, input.data.inApp)
  return result.ok ? result : { ok: false, error: result.errorKey }
}
