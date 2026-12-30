/**
 * Where the welcome step ends (specs/signup-landing): the new account's profile when the sign-up
 * started with nothing pending (SL-01), or back to the page when an action brought the person there
 * (SL-03).
 */
export type Landing = 'profile' | 'page'

/**
 * A landing that came from outside (the query of Google's way back, its cookie): only `profile`
 * is one; anything else, or nothing, goes back to the page, as before this spec.
 */
export function parseLanding(value: unknown): Landing {
  return value === 'profile' ? 'profile' : 'page'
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
