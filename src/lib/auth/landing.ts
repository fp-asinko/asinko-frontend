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
