// @vitest-environment node
import { NextRequest } from 'next/server'
import { beforeEach, describe, expect, it, vi } from 'vitest'

const TOKENS = {
  accessToken: 'access',
  refreshToken: 'refresh',
  expiresIn: 3600,
  userId: '00000000-0000-4000-8000-0000000000aa',
  email: 'ana@example.com',
  locale: null as string | null,
}
const deps = vi.hoisted(() => ({
  finishGoogle: vi.fn(),
  startSession: vi.fn(),
  updateLocale: vi.fn(),
  captureMessage: vi.fn(),
}))
vi.mock('@/lib/auth/google', () => ({
  OAUTH_COOKIE: 'asinko-oauth',
  finishGoogle: deps.finishGoogle,
}))
vi.mock('@/lib/auth/account', () => ({ startSession: deps.startSession }))
vi.mock('@/lib/auth/supabase', () => ({ supabaseAuth: { updateLocale: deps.updateLocale } }))
vi.mock('@sentry/nextjs', () => ({ captureMessage: deps.captureMessage }))

const { GET } = await import('./route')
const back = () => GET(new NextRequest('https://asinko.app/auth/callback?code=abc'))

describe('/auth/callback (specs/auth AU-10, specs/launch-0104 LA-57, LA-58)', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    deps.finishGoogle.mockResolvedValue({
      ok: true,
      tokens: { ...TOKENS },
      next: '/es/hub/macro',
      landing: 'page',
    })
    deps.startSession.mockResolvedValue({ ok: true, session: { username: 'ana_92' } })
    deps.updateLocale.mockResolvedValue({ ok: true })
  })

  it('keeps the page’s language for an account without one, and goes back', async () => {
    const response = await back()
    expect(deps.updateLocale).toHaveBeenCalledWith('access', 'es')
    expect(response.headers.get('location')).toBe('https://asinko.app/es/hub/macro')
  })

  it('leaves the language an account already has', async () => {
    deps.finishGoogle.mockResolvedValue({
      ok: true,
      tokens: { ...TOKENS, locale: 'pt' },
      next: '/es/hub/macro',
      landing: 'page',
    })
    await back()
    expect(deps.updateLocale).not.toHaveBeenCalled()
  })

  it('logs in anyway when the language is not saved, and reports it without personal data', async () => {
    deps.updateLocale.mockResolvedValue({ ok: false, reason: 'unavailable' })
    const response = await back()
    expect(response.headers.get('location')).toBe('https://asinko.app/es/hub/macro')
    expect(deps.captureMessage).toHaveBeenCalledWith('Auth: the account language was not saved', {
      level: 'warning',
      tags: { reason: 'unavailable', from: 'google' },
    })
  })

  it('saves nothing when the login failed', async () => {
    deps.finishGoogle.mockResolvedValue({ ok: false, next: '/en', landing: 'page' })
    const response = await back()
    expect(deps.updateLocale).not.toHaveBeenCalled()
    expect(response.headers.get('location')).toContain('/en/login?error=google')
  })
})
