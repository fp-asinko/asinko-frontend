'use server'

import { recoveryRedirect } from '@/lib/auth/recovery'
import { requestOrigin } from '@/lib/auth/recovery-cookie'
import { supabaseAuth } from '@/lib/auth/supabase'
import type { ActionResult } from '@/lib/result'
import { getViewer } from '@/lib/session'
import { getAccountEmail } from '@/lib/auth/account-email'

/**
 * "Change password" in Settings (specs/profile-menu PM-09): the recovery email, to the session's
 * address (never one the browser sends), back to the site, where "Choose a new password" opens (specs/password-recovery § 12).
 */
export async function sendPasswordEmail(): Promise<ActionResult<null>> {
  if (!(await getViewer())) return { ok: false, error: 'api.errors.UNAUTHENTICATED' }
  const email = await getAccountEmail()
  if (!email || !supabaseAuth) return { ok: false, error: 'api.errors.UNAVAILABLE' }

  const redirectTo = recoveryRedirect(await requestOrigin(), '/')
  const sent = await supabaseAuth.recover(email, redirectTo)
  if (sent.ok) return { ok: true, data: null }
  return {
    ok: false,
    error: sent.reason === 'rateLimited' ? 'api.errors.RATE_LIMITED' : 'api.errors.UNAVAILABLE',
  }
}
