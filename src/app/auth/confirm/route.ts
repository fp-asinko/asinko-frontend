import { NextResponse, type NextRequest } from 'next/server'
import {
  CONFIRM_COOKIE,
  CONFIRM_MAX_AGE,
  confirmTarget,
  confirmToken,
  serializeConfirm,
} from '@/lib/auth/confirm'
import { secureCookies } from '@/lib/auth/session'
import { confirmEmailPath } from '../paths'

/**
 * The confirmation email's link (specs/launch-0104 LA-41, design.md § 3.3). Does not call
 * Supabase: a mail scanner that opens the link first would spend the token. Keeps it in an
 * HttpOnly cookie, with where the welcome step ends, and goes back to the page without it in the
 * URL, where the account modal asks to Continue; the step tells an expired link.
 */
export function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams
  const token = confirmToken(params)
  const { next, landing } = confirmTarget(params)
  const response = NextResponse.redirect(new URL(confirmEmailPath(next), request.nextUrl.origin))
  if (token) {
    response.cookies.set(CONFIRM_COOKIE, serializeConfirm({ token, next, landing }), {
      httpOnly: true,
      // Lax: the click from the email is a top-level navigation, which carries it.
      sameSite: 'lax',
      secure: secureCookies(),
      path: '/',
      maxAge: CONFIRM_MAX_AGE,
    })
  } else {
    // Another link's token must not be continued with this one.
    response.cookies.delete({ name: CONFIRM_COOKIE, path: '/' })
  }
  return response
}
