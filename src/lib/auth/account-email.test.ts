// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { getAccountEmail } from './account-email'

const deps = vi.hoisted(() => ({
  readSession: vi.fn(),
  email: vi.fn(),
  env: { API_MOCKS: 'false' },
}))
vi.mock('./session', () => ({ readSession: deps.readSession }))
vi.mock('./supabase', () => ({ supabaseAuth: { email: deps.email } }))
vi.mock('@/env', () => ({ env: deps.env }))

beforeEach(() => {
  vi.clearAllMocks()
  deps.env.API_MOCKS = 'false'
})

describe('getAccountEmail (specs/profile-menu PM-09)', () => {
  it("asks Supabase with the session's token", async () => {
    deps.readSession.mockResolvedValue({ accessToken: 'access' })
    deps.email.mockResolvedValue('maria@example.com')
    expect(await getAccountEmail()).toBe('maria@example.com')
    expect(deps.email).toHaveBeenCalledWith('access')
  })

  it('knows none without a session, but the demo one with every route mocked', async () => {
    deps.readSession.mockResolvedValue(null)
    expect(await getAccountEmail()).toBeNull()
    deps.env.API_MOCKS = 'all'
    expect(await getAccountEmail()).toBe('demo@asinko.dev')
    expect(deps.email).not.toHaveBeenCalled()
  })
})
