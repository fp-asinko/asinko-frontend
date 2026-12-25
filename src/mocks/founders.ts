import type { MockResponse } from './types'

/**
 * Juan's and MegasCapitalis's profiles on `dev` as founders (specs/founder-badge FB-02), with
 * API_MOCKS=missing, while the backend does not mark them: its `FOUNDER` goes to who signed up on
 * the waitlist, and the PO's cohort is asked in para-backend-2026-12-25.md. The username as the
 * backend sends it: the comparison is exact.
 */
export const FOUNDERS: readonly string[] = ['juansegundomartinez', 'MegasCapitalis']

/** A real profile of the list with `FOUNDER` added to its `badges`; anything else as is. */
export function withFounder(response: MockResponse): MockResponse {
  const body = response.body
  if (response.status !== 200 || typeof body !== 'object' || body === null) return response
  if (!('username' in body) || typeof body.username !== 'string') return response
  if (!FOUNDERS.includes(body.username)) return response
  const badges = 'badges' in body && Array.isArray(body.badges) ? body.badges : []
  return badges.includes('FOUNDER')
    ? response
    : { ...response, body: { ...body, badges: [...badges, 'FOUNDER'] } }
}
