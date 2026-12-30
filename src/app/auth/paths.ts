import { routing } from '@/i18n/routing'
import { safeNext } from '@/lib/auth/next'

// Lives with the landing, so the actions reach it too (structure.md: nothing imports from app/).
export { welcomePath } from '@/lib/auth/landing'

// Where Google's way back lands (specs/auth AU-10, AU-11), in the language of the page the person
// was on: the Route Handlers live outside the locale.

/** The locale of a path of this site (es for `/es/hub/macro`), or the default one. */
export function localeOf(path: string): string {
  const first = path.split(/[/?#]/)[1] ?? ''
  return (routing.locales as readonly string[]).includes(first) ? first : routing.defaultLocale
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

/**
 * Back to the page where the account was created, marked so it opens "Confirm your email" in the
 * account modal (specs/launch-0104 design.md § 3.1), as the recovery link opens its form.
 */
export function confirmEmailPath(next: unknown): string {
  const url = new URL(safeNext(next), 'http://site')
  url.searchParams.set('confirm', '1')
  return `${url.pathname}${url.search}`
}
