import { beforeEach, describe, expect, it, vi } from 'vitest'
import { joinWaitlist } from './join-waitlist.action'

const state = vi.hoisted(() => ({
  viewer: null as { id: string } | null,
  join: vi.fn(),
}))
vi.mock('@/lib/session', () => ({ getViewer: async () => state.viewer }))
vi.mock('../lib/waitlist-api', () => ({ joinWaitlistAs: state.join }))

describe('joinWaitlist (specs/season-tokens-banner ST-09, ST-11)', () => {
  beforeEach(() => {
    state.viewer = { id: 'user-1' }
    state.join.mockReset()
  })

  it('asks for an account without a session, without calling the API', async () => {
    state.viewer = null
    expect(await joinWaitlist()).toEqual({ ok: false, error: 'api.errors.UNAUTHENTICATED' })
    expect(state.join).not.toHaveBeenCalled()
  })

  it("joins with the session's userId", async () => {
    state.join.mockResolvedValue({ ok: true, data: { joined: true } })
    expect(await joinWaitlist()).toEqual({ ok: true, data: { joined: true } })
    expect(state.join).toHaveBeenCalledWith('user-1')
  })

  it("answers the API's error key, never its message", async () => {
    state.join.mockResolvedValue({
      ok: false,
      errorKey: 'api.errors.UNAVAILABLE',
      kind: 'unexpected',
    })
    expect(await joinWaitlist()).toEqual({ ok: false, error: 'api.errors.UNAVAILABLE' })
  })
})
