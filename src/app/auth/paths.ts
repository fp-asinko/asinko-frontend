import { routing } from '@/i18n/routing'
import type { Landing } from '@/lib/auth/landing'
import { safeNext } from '@/lib/auth/next'

// Where Google's way back lands (specs/auth AU-10, AU-11), in the language of the page the person
// was on: the Route Handlers live outside the locale.

/** The locale of a path of this site (es for `/es/hub/macro`), or the default one. */
export function localeOf(path: string): string {
  const first = path.split(/[/?#]/)[1] ?? ''
  return (routing.locales as readonly string[]).includes(first) ? first : routing.defaultLocale
}

/**
 * Back where the person was, marked so the page opens the second step in the account modal: the
 * username, the photo and the terms (AU-11, design.md § 12). Without JavaScript, /welcome. The mark
 * says where that step ends: `profile`, or `1` for back to the page (specs/signup-landing SL-05).
 */
export function welcomePath(next: string, landing: Landing = 'page'): string {
  const url = new URL(next, 'http://site')
  url.searchParams.set('welcome', landing === 'profile' ? 'profile' : '1')
  return `${url.pathname}${url.search}`
}

/** The login page saying Google did not work, coming back to `next` after it. */
export function googleErrorPath(next: string): string {
  return `/${localeOf(next)}/login?error=google&next=${encodeURIComponent(next)}`
}

/**
 * Back to the page where the email was asked for, marked so it opens "Choose a new password" in
 * the account modal (specs/password-recovery design.md § 12, PO 2026-11-21), as Google's way back
 * opens the welcome step. Its language is that page's.
 */
export function resetPasswordPath(next: unknown): string {
  const url = new URL(safeNext(next), 'http://site')
  url.searchParams.set('reset', '1')
  return `${url.pathname}${url.search}`
}
