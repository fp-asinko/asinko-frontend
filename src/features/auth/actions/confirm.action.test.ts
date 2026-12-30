// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { KeptConfirm } from '@/lib/auth/confirm'

const USER_ID = '00000000-0000-4000-8000-0000000000aa'
const TOKENS = {
  accessToken: 'access',
  refreshToken: 'refresh',
  expiresIn: 3600,
  userId: USER_ID,
  email: 'ana@example.com',
}

type Fn = ReturnType<typeof vi.fn>
type Auth = { verifySignup: Fn; resendConfirmation: Fn }

const deps = vi.hoisted(() => ({
  auth: null as Auth | null,
  kept: null as KeptConfirm | null,
  startSession: vi.fn(),
  clearConfirm: vi.fn(),
  revalidatePath: vi.fn(),
}))
vi.mock('@/lib/auth/supabase', () => ({
  get supabaseAuth() {
    return deps.auth
  },
}))
vi.mock('@/lib/auth/confirm-cookie', () => ({
  readConfirm: async () => deps.kept,
  clearConfirm: deps.clearConfirm,
}))
vi.mock('@/lib/auth/recovery-cookie', () => ({ requestOrigin: async () => 'https://asinko.app' }))
vi.mock('@/lib/auth/account', () => ({ startSession: deps.startSession }))
vi.mock('next/cache', () => ({ revalidatePath: deps.revalidatePath }))

const { confirmEmail } = await import('./confirm-email.action')
const { resendConfirmation } = await import('./resend-confirmation.action')

function auth(): Auth {
  if (!deps.auth) throw new Error('no auth')
  return deps.auth
}

describe('email confirmation actions (specs/launch-0104 design.md § 3.3)', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    deps.auth = {
      verifySignup: vi.fn(async () => ({ ok: true, tokens: TOKENS })),
      resendConfirmation: vi.fn(async () => ({ ok: true })),
    }
    deps.kept = { token: 'abc123def456', next: '/es/hub/macro', landing: 'profile' }
    deps.startSession.mockResolvedValue({ ok: true, session: { username: null } })
  })

  describe('confirmEmail (LA-42, LA-43)', () => {
    it('spends the token, starts the session and goes on to the welcome step', async () => {
      expect(await confirmEmail()).toEqual({
        ok: true,
        data: { destination: '/es/hub/macro?welcome=profile' },
      })
      expect(auth().verifySignup).toHaveBeenCalledWith('abc123def456')
      expect(deps.startSession).toHaveBeenCalledWith(TOKENS)
      expect(deps.clearConfirm).toHaveBeenCalled()
      expect(deps.revalidatePath).toHaveBeenCalledWith('/', 'layout')
    })

    it('only goes back when the account already has its username', async () => {
      deps.startSession.mockResolvedValue({ ok: true, session: { username: 'ana_92' } })
      expect(await confirmEmail()).toEqual({ ok: true, data: { destination: '/es/hub/macro' } })
    })

    it('says the link expired without a cookie, without calling Supabase', async () => {
      deps.kept = null
      expect(await confirmEmail()).toEqual({ ok: false, error: 'auth.confirm.expired' })
      expect(auth().verifySignup).not.toHaveBeenCalled()
    })

    it('says the link expired, and forgets it, when Supabase refuses the token', async () => {
      auth().verifySignup.mockResolvedValue({ ok: false, reason: 'expired' })
      expect(await confirmEmail()).toEqual({ ok: false, error: 'auth.confirm.expired' })
      expect(deps.clearConfirm).toHaveBeenCalled()
      expect(deps.startSession).not.toHaveBeenCalled()
    })

    it('keeps the link when Supabase is down, to try again', async () => {
      auth().verifySignup.mockResolvedValue({ ok: false, reason: 'unavailable' })
      expect(await confirmEmail()).toEqual({ ok: false, error: 'auth.errors.unavailable' })
      expect(deps.clearConfirm).not.toHaveBeenCalled()
    })

    it('says unavailable when the profile cannot be read, and without Supabase', async () => {
      deps.startSession.mockResolvedValue({ ok: false, reason: 'unavailable' })
      expect(await confirmEmail()).toEqual({ ok: false, error: 'auth.errors.unavailable' })
      deps.auth = null
      expect(await confirmEmail()).toEqual({ ok: false, error: 'auth.errors.unavailable' })
    })
  })

  describe('resendConfirmation (LA-43, LA-44)', () => {
    it('sends the link again, coming back through /auth/confirm', async () => {
      expect(
        await resendConfirmation({ email: ' ana@example.com ', next: '/en', landing: 'profile' }),
      ).toEqual({ ok: true, data: null })
      expect(auth().resendConfirmation).toHaveBeenCalledWith(
        'ana@example.com',
        'https://asinko.app/auth/confirm?next=%2Fen&landing=profile',
      )
    })

    it('refuses an invalid email before calling Supabase', async () => {
      expect(await resendConfirmation({ email: 'not-an-email' })).toMatchObject({
        ok: false,
        fieldErrors: { email: ['auth.fields.email.invalid'] },
      })
      expect(auth().resendConfirmation).not.toHaveBeenCalled()
    })

    it('says too many tries, and unavailable when Supabase is down or missing', async () => {
      auth().resendConfirmation.mockResolvedValue({ ok: false, reason: 'rateLimited' })
      expect(await resendConfirmation({ email: 'ana@example.com' })).toEqual({
        ok: false,
        error: 'auth.errors.rateLimited',
      })
      auth().resendConfirmation.mockResolvedValue({ ok: false, reason: 'unavailable' })
      expect(await resendConfirmation({ email: 'ana@example.com' })).toMatchObject({
        error: 'auth.errors.unavailable',
      })
      deps.auth = null
      expect(await resendConfirmation({ email: 'ana@example.com' })).toMatchObject({
        error: 'auth.errors.unavailable',
      })
    })
  })
})
