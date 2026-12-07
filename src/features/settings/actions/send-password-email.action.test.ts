// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { sendPasswordEmail } from './send-password-email.action'

const deps = vi.hoisted(() => ({
  getViewer: vi.fn(),
  getAccountEmail: vi.fn(),
  recover: vi.fn(),
}))
vi.mock('@/lib/session', () => ({ getViewer: deps.getViewer }))
vi.mock('@/lib/auth/account-email', () => ({ getAccountEmail: deps.getAccountEmail }))
vi.mock('@/lib/auth/supabase', () => ({ supabaseAuth: { recover: deps.recover } }))
vi.mock('@/lib/auth/recovery-cookie', () => ({ requestOrigin: async () => 'https://asinko.app' }))

beforeEach(() => {
  vi.clearAllMocks()
  deps.getViewer.mockResolvedValue({ id: 'u1', username: 'maria' })
  deps.getAccountEmail.mockResolvedValue('maria@example.com')
  deps.recover.mockResolvedValue({ ok: true })
})

describe('sendPasswordEmail (specs/profile-menu PM-09)', () => {
  it("sends the recovery email to the session's address, back to the site", async () => {
    expect(await sendPasswordEmail()).toEqual({ ok: true, data: null })
    expect(deps.recover).toHaveBeenCalledWith(
      'maria@example.com',
      'https://asinko.app/auth/reset?next=%2F',
    )
  })

  it('needs a session', async () => {
    deps.getViewer.mockResolvedValue(null)
    expect(await sendPasswordEmail()).toEqual({ ok: false, error: 'api.errors.UNAUTHENTICATED' })
    expect(deps.recover).not.toHaveBeenCalled()
  })

  it('says when the email is unknown, or Supabase limits or fails', async () => {
    deps.getAccountEmail.mockResolvedValueOnce(null)
    expect(await sendPasswordEmail()).toEqual({ ok: false, error: 'api.errors.UNAVAILABLE' })
    deps.recover.mockResolvedValueOnce({ ok: false, reason: 'rateLimited' })
    expect(await sendPasswordEmail()).toEqual({ ok: false, error: 'api.errors.RATE_LIMITED' })
    deps.recover.mockResolvedValueOnce({ ok: false, reason: 'unavailable' })
    expect(await sendPasswordEmail()).toEqual({ ok: false, error: 'api.errors.UNAVAILABLE' })
  })
})
