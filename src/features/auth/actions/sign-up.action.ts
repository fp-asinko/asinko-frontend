'use server'

import { revalidatePath } from 'next/cache'
import { getLocale } from 'next-intl/server'
import { confirmRedirect } from '@/lib/auth/confirm'
import { requestOrigin } from '@/lib/auth/recovery-cookie'
import { writeSession } from '@/lib/auth/session'
import { sessionFromTokens } from '@/lib/auth/session-cookie'
import { supabaseAuth } from '@/lib/auth/supabase'
import { ACCOUNT_LOCALES, type AccountLocale } from '@/lib/auth/supabase-auth'
import type { ActionResult } from '@/lib/result'
import { signUpActionSchema } from '../schemas/auth.schema'
import { authFailure, invalidForm, UNAVAILABLE } from './auth-results'

export type SignUpDone =
  | { needsProfile: true; suggestion: string | null }
  /** Supabase waits for the email's link (specs/launch-0104 LA-40): "Check your email". */
  | { confirm: true; email: string }

/** The page's language, for the account's emails (LA-55). */
async function accountLocale(): Promise<AccountLocale | undefined> {
  const locale = await getLocale()
  return (ACCOUNT_LOCALES as readonly string[]).includes(locale)
    ? (locale as AccountLocale)
    : undefined
}

/**
 * Creates the account with email and password (specs/auth AU-05, AU-07, design.md § 11). Without
 * email confirmation, signed in from here on, without a username yet: the welcome screen asks for
 * it, with the photo and the terms. With it (specs/launch-0104 LA-40), nothing is signed in: the
 * email's link comes back through /auth/confirm to `next`. An email that already has an account
 * answers the same, so the form never says whether it exists.
 */
export async function signUp(raw: unknown): Promise<ActionResult<SignUpDone>> {
  const parsed = signUpActionSchema.safeParse(raw)
  if (!parsed.success) return invalidForm(parsed.error)
  if (!supabaseAuth) return UNAVAILABLE

  const { email, password, next = '/', landing = 'page' } = parsed.data
  const created = await supabaseAuth.signUp(email, password, {
    locale: await accountLocale(),
    redirectTo: confirmRedirect(await requestOrigin(), next, landing),
  })
  if (!created.ok) return authFailure(created.reason)
  if (!('tokens' in created)) return { ok: true, data: { confirm: true, email } }
  const session = sessionFromTokens(created.tokens, null)
  await writeSession(session)
  revalidatePath('/', 'layout')
  // The second step starts from it (AU-11).
  return { ok: true, data: { needsProfile: true, suggestion: session.suggestion ?? null } }
}
