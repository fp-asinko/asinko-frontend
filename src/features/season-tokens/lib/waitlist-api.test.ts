import { beforeEach, describe, expect, it, vi } from 'vitest'
import { DEMO_USER } from '@/mocks/demo-user'
import { MOCK_ROUTES } from '@/mocks/handlers'
import { resetWaitlists } from '@/mocks/waitlists'
import { getWaitlistStatus, joinWaitlistAs } from './waitlist-api'

// The real client against the mock routes (P-070); a route left out reaches a fetch that fails.
const state = vi.hoisted(() => ({ viewer: null as { id: string } | null }))
vi.mock('@/lib/session', () => ({ getViewer: async () => state.viewer }))
vi.mock('@/lib/api', async () => {
  const { createApiClient } = await import('@/lib/api/create-client')
  return {
    apiRequest: (request: Parameters<ReturnType<typeof createApiClient>>[0]) =>
      createApiClient({
        baseUrl: 'http://mock',
        fetch: () => Promise.reject(new Error('offline')),
        mocks: MOCK_ROUTES,
        onUnexpected: () => {},
      })(request),
  }
})

describe('waitlist-api (P-070, specs/season-tokens-banner)', () => {
  beforeEach(() => {
    resetWaitlists()
    state.viewer = { id: DEMO_USER.id }
  })

  it('is "guest" without a session, without asking', async () => {
    state.viewer = null
    expect(await getWaitlistStatus()).toBe('guest')
  })

  it('is "open" off the list and "joined" after joining (ST-09, ST-10)', async () => {
    expect(await getWaitlistStatus()).toBe('open')
    expect(await joinWaitlistAs(DEMO_USER.id)).toEqual({ ok: true, data: { joined: true } })
    expect(await getWaitlistStatus()).toBe('joined')
  })

  it('is "open" when the list cannot be read (ST-12)', async () => {
    state.viewer = { id: 'not-a-uuid' }
    expect(await getWaitlistStatus()).toBe('open')
  })

  it('answers the failure when joining fails (ST-11)', async () => {
    expect(await joinWaitlistAs('not-a-uuid')).toMatchObject({ ok: false, status: 422 })
  })
})
