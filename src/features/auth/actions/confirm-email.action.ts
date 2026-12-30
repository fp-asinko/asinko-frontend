'use server'

import { revalidatePath } from 'next/cache'
import { welcomePath } from '@/lib/auth/landing'
import { startSession } from '@/lib/auth/account'
import { clearConfirm, readConfirm } from '@/lib/auth/confirm-cookie'
import { supabaseAuth } from '@/lib/auth/supabase'
import type { ActionResult } from '@/lib/result'
import { authFailure, UNAVAILABLE } from './auth-results'

/** The link is spent, too old or missing: the step offers a new one (LA-43). */
const EXPIRED: ActionResult<never> = { ok: false, error: 'auth.confirm.expired' }

/**
 * Confirms the email with the link's token (specs/launch-0104 LA-42, design.md § 3.3). A public
 * endpoint: the only proof is the link, kept in an HttpOnly cookie by /auth/confirm. Spent, the
 * session starts and the page goes on to where the welcome step opens, as back from Google.
 */
export async function confirmEmail(): Promise<ActionResult<{ destination: string }>> {
  const auth = supabaseAuth
  if (!auth) return UNAVAILABLE
  const kept = await readConfirm()
  if (!kept) return EXPIRED

  const verified = await auth.verifySignup(kept.token)
  if (!verified.ok) {
    if (verified.reason !== 'expired') return authFailure(verified.reason)
    await clearConfirm()
    return EXPIRED
  }
  await clearConfirm()
  const started = await startSession(verified.tokens)
  if (!started.ok) return UNAVAILABLE

  revalidatePath('/', 'layout')
  // A new account has no username yet; one that already chose it only goes back (AU-11).
  const destination = started.session.username ? kept.next : welcomePath(kept.next, kept.landing)
  return { ok: true, data: { destination } }
}
