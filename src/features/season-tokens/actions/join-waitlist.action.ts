'use server'

import type { ActionResult } from '@/lib/result'
import { getViewer } from '@/lib/session'
import { joinWaitlistAs } from '../lib/waitlist-api'

/**
 * "Notify me at launch" (specs/season-tokens-banner ST-09). A public endpoint with no input: it
 * checks the session itself and takes the userId from it.
 */
export async function joinWaitlist(): Promise<ActionResult<{ joined: true }>> {
  const viewer = await getViewer()
  if (!viewer) return { ok: false, error: 'api.errors.UNAUTHENTICATED' }
  const result = await joinWaitlistAs(viewer.id)
  return result.ok ? result : { ok: false, error: result.errorKey }
}
