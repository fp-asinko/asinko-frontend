'use server'

import { confirmRedirect } from '@/lib/auth/confirm'
import { requestOrigin } from '@/lib/auth/recovery-cookie'
import { supabaseAuth } from '@/lib/auth/supabase'
import type { ActionResult } from '@/lib/result'
import { resendConfirmationSchema } from '../schemas/auth.schema'
import { authFailure, invalidForm, UNAVAILABLE } from './auth-results'

/**
 * Sends the confirmation link again (specs/launch-0104 LA-43, LA-44). A public endpoint: validates
 * its input, and answers the same whether the email has an account waiting or not.
 */
export async function resendConfirmation(raw: unknown): Promise<ActionResult<null>> {
  const parsed = resendConfirmationSchema.safeParse(raw)
  if (!parsed.success) return invalidForm(parsed.error)
  if (!supabaseAuth) return UNAVAILABLE

  const { email, next = '/', landing = 'page' } = parsed.data
  const sent = await supabaseAuth.resendConfirmation(
    email,
    confirmRedirect(await requestOrigin(), next, landing),
  )
  return sent.ok ? { ok: true, data: null } : authFailure(sent.reason)
}
