'use server'

import type { ActionResult } from '@/lib/result'
import { getViewer } from '@/lib/session'
import { markOnboardingDone } from '../lib/onboarding-api'

/**
 * Finish, Skip on the last step, or closing the modal (specs/onboarding R2-4, D-09): marks the
 * onboarding with the session's userId and leaves where to go to the modal. A failed mark does
 * not stop anyone (OB-11): the client of the API already reported it.
 */
export async function finishOnboarding(): Promise<ActionResult<null>> {
  const viewer = await getViewer()
  if (!viewer) return { ok: false, error: 'api.errors.UNAUTHENTICATED' }
  await markOnboardingDone(viewer.id)
  return { ok: true, data: null }
}
