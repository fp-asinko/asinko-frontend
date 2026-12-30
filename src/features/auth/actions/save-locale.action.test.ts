// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from 'vitest'

const deps = vi.hoisted(() => ({
  auth: { updateLocale: vi.fn() } as { updateLocale: ReturnType<typeof vi.fn> } | null,
  session: null as { accessToken: string } | null,
  captureMessage: vi.fn(),
}))
vi.mock('@/lib/auth/supabase', () => ({
  get supabaseAuth() {
    return deps.auth
  },
}))
vi.mock('@/lib/auth/session', () => ({ readSession: async () => deps.session }))
vi.mock('@sentry/nextjs', () => ({ captureMessage: deps.captureMessage }))

const { saveLocale } = await import('./save-locale.action')

describe('saveLocale (specs/launch-0104 LA-56, LA-58)', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    deps.auth = { updateLocale: vi.fn(async () => ({ ok: true })) }
    deps.session = { accessToken: 'access' }
  })

  it('saves the language for the session’s account', async () => {
    expect(await saveLocale('pt')).toEqual({ ok: true, data: null })
    expect(deps.auth?.updateLocale).toHaveBeenCalledWith('access', 'pt')
  })

  it('does nothing without a session', async () => {
    deps.session = null
    expect(await saveLocale('es')).toEqual({ ok: true, data: null })
    expect(deps.auth?.updateLocale).not.toHaveBeenCalled()
  })

  it('refuses anything but en, es or pt', async () => {
    expect(await saveLocale('pt-BR')).toMatchObject({ ok: false })
    expect(await saveLocale({ locale: 'es' })).toMatchObject({ ok: false })
    expect(deps.auth?.updateLocale).not.toHaveBeenCalled()
  })

  it('reports a failure without the email or the id', async () => {
    deps.auth!.updateLocale.mockResolvedValue({ ok: false, reason: 'unavailable' })
    expect(await saveLocale('es')).toEqual({ ok: false, error: 'auth.errors.unavailable' })
    expect(deps.captureMessage).toHaveBeenCalledWith('Auth: the account language was not saved', {
      level: 'warning',
      tags: { reason: 'unavailable', from: 'menu' },
    })
  })

  it('says unavailable without Supabase', async () => {
    deps.auth = null
    expect(await saveLocale('es')).toEqual({ ok: false, error: 'auth.errors.unavailable' })
  })
})
