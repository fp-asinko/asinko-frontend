import type { MockResponse } from './types'

/**
 * The founding cohort while the backend does not mark it (P-071, specs/founder-badge FB-02): with
 * API_MOCKS=missing, these real profiles of `dev` come out as founders: Juan's and Federico Piva's
 * (Q2). The username as the backend sends it: the comparison is exact.
 */
export const FOUNDERS: readonly string[] = ['juansegundomartinez', 'MegasCapitalis']

/** A real profile with `isFounder` on top when its username is in the list; anything else as is. */
export function withFounder(response: MockResponse): MockResponse {
  const body = response.body
  if (response.status !== 200 || typeof body !== 'object' || body === null) return response
  if (!('username' in body) || typeof body.username !== 'string') return response
  return FOUNDERS.includes(body.username)
    ? { ...response, body: { ...body, isFounder: true } }
    : response
}
