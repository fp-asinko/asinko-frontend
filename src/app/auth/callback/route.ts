import * as Sentry from '@sentry/nextjs'
import { NextResponse, type NextRequest } from 'next/server'
import { startSession } from '@/lib/auth/account'
import { finishGoogle, OAUTH_COOKIE } from '@/lib/auth/google'
import { googleErrorPath, localeOf, welcomePath } from '../paths'
import { supabaseAuth } from '@/lib/auth/supabase'
import type { AccountLocale, AuthTokens, SupabaseAuth } from '@/lib/auth/supabase-auth'

/**
 * A first login with Google leaves the account without a language for its emails: the page's
 * (specs/launch-0104 LA-57). A failure never stops the login (LA-58), and is reported without the
 * email or the id.
 */
async function keepLocale(auth: SupabaseAuth, tokens: AuthTokens, next: string) {
  if (tokens.locale) return
  const saved = await auth.updateLocale(tokens.accessToken, localeOf(next) as AccountLocale)
  if (!saved.ok) {
    Sentry.captureMessage('Auth: the account language was not saved', {
      level: 'warning',
      tags: { reason: saved.reason, from: 'google' },
    })
  }
}

/**
 * Back from Google (specs/auth AU-10, AU-11): exchanges the code with the verifier the person left,
 * starts the session, and goes back where they were, or to choose a username first. If anything
 * fails, the login page says so.
 */
export async function GET(request: NextRequest) {
  const origin = request.nextUrl.origin
  const result = supabaseAuth
    ? await finishGoogle(
        supabaseAuth,
        request.nextUrl.searchParams.get('code'),
        request.cookies.get(OAUTH_COOKIE)?.value,
      )
    : null
  const started = result?.ok ? await startSession(result.tokens) : null
  if (supabaseAuth && result?.ok && started?.ok)
    await keepLocale(supabaseAuth, result.tokens, result.next)

  const next = result?.next ?? '/'
  const target = !started?.ok
    ? googleErrorPath(next)
    : started.session.username
      ? next
      : welcomePath(next, result?.landing)
  const response = NextResponse.redirect(new URL(target, origin))
  response.cookies.delete({ name: OAUTH_COOKIE, path: '/auth' })
  return response
}
