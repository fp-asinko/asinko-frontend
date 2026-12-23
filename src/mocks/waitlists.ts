import type { MockResponse } from './types'

// The waitlists (P-070, proposal, specs/season-tokens-banner): in this process's memory, by list and
// userId. The mock cannot see the session, so any valid userId is taken, as the widgets of a real
// group (with API_MOCKS=true it is always the demo user's); the backend answers 403 USER_MISMATCH
// when it is not the session's. The demo user starts off every list.

export const WAITLISTS = ['season-tokens'] as const

const JOINED = new Map<string, Set<string>>()

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

const error = (status: number, code: string): MockResponse => ({
  status,
  body: { error: { code, message: 'Error simulado' } },
})

function refused(name: string, userId: unknown): MockResponse | null {
  if (!(WAITLISTS as readonly string[]).includes(name)) return error(404, 'NOT_FOUND')
  return typeof userId === 'string' && UUID.test(userId) ? null : error(422, 'VALIDATION_ERROR')
}

/** GET /waitlists/{name}?userId= */
export function waitlistStatus(name: string, userId: unknown): MockResponse {
  const refusal = refused(name, userId)
  if (refusal) return refusal
  return { status: 200, body: { joined: JOINED.get(name)?.has(userId as string) ?? false } }
}

/** PUT /waitlists/{name} { userId }: idempotent. */
export function joinWaitlist(name: string, body: unknown): MockResponse {
  const userId = typeof body === 'object' && body !== null && 'userId' in body ? body.userId : null
  const refusal = refused(name, userId)
  if (refusal) return refusal
  const joined = JOINED.get(name) ?? new Set<string>()
  joined.add(userId as string)
  JOINED.set(name, joined)
  return { status: 200, body: { joined: true } }
}

/** Tests only: the lists back as they start. */
export function resetWaitlists() {
  JOINED.clear()
}
