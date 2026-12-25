// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { getSignupPrefill } from './signup-prefill.action'

const deps = vi.hoisted(() => ({
  session: null as Record<string, unknown> | null,
  prefill: vi.fn(async () => ({
    name: 'Ana',
    avatarUrl: null,
    username: 'ana',
    identity: 'ALIAS' as const,
    isPublic: true,
  })),
}))
vi.mock('@/lib/auth/session', () => ({ readSession: async () => deps.session }))
vi.mock('../onboarding/lib/onboarding-api', () => ({ getSignupPrefillOf: deps.prefill }))

describe('getSignupPrefill (specs/onboarding R3-2, OB3-01)', () => {
  beforeEach(() => deps.prefill.mockClear())

  it("asks the prefill of the session's own account while it has no profile", async () => {
    deps.session = { userId: 'u-1', username: null }
    expect(await getSignupPrefill()).toMatchObject({ name: 'Ana', identity: 'ALIAS' })
    expect(deps.prefill).toHaveBeenCalledWith('u-1')
  })

  it('gives nothing without a session or with a profile already', async () => {
    for (const session of [null, { userId: 'u-1', username: 'ana' }]) {
      deps.session = session
      expect(await getSignupPrefill()).toBeNull()
    }
    expect(deps.prefill).not.toHaveBeenCalled()
  })
})
