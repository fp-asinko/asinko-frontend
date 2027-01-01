import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { router } from '@/test/navigation-mock'
import { renderWithIntl } from '@/test/render-with-intl'
import { LoginPageForm, WelcomePageForm } from './page-forms'

// The forms of the login and welcome pages (specs/auth AU-03, specs/signup-landing, specs/launch-0104
// LA-40 and LA-44). They load deferred, as on the page: each test waits for its first field.
vi.mock('@/i18n/navigation', () => import('@/test/navigation-mock'))
const actions = vi.hoisted(() => ({ logIn: vi.fn(), signUp: vi.fn() }))
vi.mock('../actions/log-in.action', () => ({ logIn: actions.logIn }))
vi.mock('../actions/sign-up.action', () => ({ signUp: actions.signUp }))
const profile = vi.hoisted(() => ({ createProfile: vi.fn() }))
vi.mock('../actions/create-profile.action', () => ({ createProfile: profile.createProfile }))
vi.mock('../actions/set-avatar.action', () => ({ setAvatar: vi.fn(), setBanner: vi.fn() }))
vi.mock('../onboarding/actions/load-onboarding-step.action', () => ({
  loadOnboardingStep: vi.fn(async () => ({ ok: false, error: 'api.errors.UNAVAILABLE' })),
}))
vi.mock('../onboarding/actions/save-onboarding-answers.action', () => ({
  saveOnboardingAnswers: vi.fn(),
}))
vi.mock('../onboarding/actions/finish-onboarding.action', () => ({
  finishOnboarding: vi.fn(async () => ({ ok: true, data: null })),
}))
vi.mock('@/lib/communities/join-community.action', () => ({ joinCommunity: vi.fn() }))
vi.mock('@/lib/communities/leave-community.action', () => ({ leaveCommunity: vi.fn() }))
vi.mock('../actions/signup-prefill.action', () => ({ getSignupPrefill: async () => null }))
vi.mock('../actions/check-username.action', () => ({ checkUsername: async () => 'unknown' }))
vi.mock('../actions/confirm-email.action', () => ({ confirmEmail: vi.fn() }))
const resend = vi.hoisted(() => ({ resendConfirmation: vi.fn() }))
vi.mock('../actions/resend-confirmation.action', () => ({
  resendConfirmation: resend.resendConfirmation,
}))
vi.mock('../actions/request-recovery.action', () => ({ requestRecovery: vi.fn() }))
vi.mock('../actions/reset-password.action', () => ({ resetPassword: vi.fn() }))
vi.mock('@/components/organisms/toaster/notify', () => ({ notify: vi.fn() }))

beforeEach(() => vi.clearAllMocks())

describe('the login page form (AU-03)', () => {
  it('goes to choose a username when the account has none', async () => {
    actions.logIn.mockResolvedValue({ ok: true, data: { needsProfile: true } })
    renderWithIntl(<LoginPageForm mode="login" next="/es/hub/macro" />)
    await userEvent.type(await screen.findByLabelText('Email', {}, { timeout: 5000 }), 'a@b.co')
    await userEvent.type(screen.getByLabelText('Password'), 'secret')
    await userEvent.click(screen.getByRole('button', { name: 'Log in' }))
    await vi.waitFor(() =>
      expect(router.replace).toHaveBeenCalledWith({
        pathname: '/welcome',
        query: { next: '/es/hub/macro' },
      }),
    )
  })

  it('without a next asked for, chooses the username without one (specs/signup-landing SL-01)', async () => {
    actions.logIn.mockResolvedValue({ ok: true, data: { needsProfile: true } })
    renderWithIntl(<LoginPageForm mode="login" next="/en" hasNext={false} />)
    await userEvent.type(await screen.findByLabelText('Email', {}, { timeout: 5000 }), 'a@b.co')
    await userEvent.type(screen.getByLabelText('Password'), 'secret')
    await userEvent.click(screen.getByRole('button', { name: 'Log in' }))
    await vi.waitFor(() =>
      expect(router.replace).toHaveBeenCalledWith({ pathname: '/welcome', query: {} }),
    )
  })

  it('switches to the recovery mode with the email written, never in the URL (PR-02)', async () => {
    renderWithIntl(<LoginPageForm mode="login" next="/es" />)
    await userEvent.type(
      await screen.findByLabelText('Email', {}, { timeout: 5000 }),
      'ana@example.com',
    )
    await userEvent.click(screen.getByRole('button', { name: 'Forgot your password?' }))
    expect(router.replace).toHaveBeenCalledWith({
      pathname: '/login',
      query: { mode: 'recover', next: '/es' },
    })
  })

  it('shows the recovery form in its mode, with the email remembered', async () => {
    const { rememberEmail } = await import('../lib/recover-email')
    rememberEmail('ana@example.com')
    renderWithIntl(<LoginPageForm mode="recover" next="/en" />)
    expect(await screen.findByLabelText('Email', {}, { timeout: 5000 })).toHaveValue(
      'ana@example.com',
    )
    expect(screen.getByRole('button', { name: 'Send link' })).toBeInTheDocument()
  })

  it('shows the sign up form in its mode', async () => {
    renderWithIntl(<LoginPageForm mode="signup" next="/en" />)
    expect(
      await screen.findByRole('button', { name: 'Create account' }, { timeout: 5000 }),
    ).toBeInTheDocument()
  })

  it('after signing up with an email to confirm, says where the link went, without sending another (specs/launch-0104 LA-40)', async () => {
    actions.signUp.mockResolvedValue({
      ok: true,
      data: { confirm: true, email: 'ana@example.com' },
    })
    renderWithIntl(<LoginPageForm mode="signup" next="/es/hub/macro" />)
    await userEvent.type(
      await screen.findByLabelText('Email', {}, { timeout: 5000 }),
      'ana@example.com',
    )
    await userEvent.type(screen.getByLabelText('Password'), 'long-enough')
    await userEvent.click(screen.getByRole('button', { name: 'Create account' }))
    expect(await screen.findByRole('status', {}, { timeout: 5000 })).toHaveTextContent(
      'We sent a link to ana@example.com.',
    )
    expect(resend.resendConfirmation).not.toHaveBeenCalled()
  })

  it('from an unconfirmed login, sends the link again right there (LA-44)', async () => {
    actions.logIn.mockResolvedValue({ ok: false, error: 'auth.errors.emailNotConfirmed' })
    resend.resendConfirmation.mockResolvedValue({ ok: true, data: null })
    renderWithIntl(<LoginPageForm mode="login" next="/en" />)
    await userEvent.type(await screen.findByLabelText('Email', {}, { timeout: 5000 }), 'a@b.co')
    await userEvent.type(screen.getByLabelText('Password'), 'secret')
    await userEvent.click(screen.getByRole('button', { name: 'Log in' }))
    await userEvent.click(await screen.findByRole('button', { name: 'Send it again' }))
    expect(await screen.findByRole('status', {}, { timeout: 5000 })).toHaveTextContent('a@b.co')
    await vi.waitFor(() =>
      expect(resend.resendConfirmation).toHaveBeenCalledWith(
        expect.objectContaining({ email: 'a@b.co' }),
      ),
    )
  })

  it('with another email, goes back to the sign up mode, keeping where it was going', async () => {
    actions.signUp.mockResolvedValue({
      ok: true,
      data: { confirm: true, email: 'ana@example.com' },
    })
    renderWithIntl(<LoginPageForm mode="signup" next="/es/hub/macro" />)
    await userEvent.type(
      await screen.findByLabelText('Email', {}, { timeout: 5000 }),
      'ana@example.com',
    )
    await userEvent.type(screen.getByLabelText('Password'), 'long-enough')
    await userEvent.click(screen.getByRole('button', { name: 'Create account' }))
    await userEvent.click(
      await screen.findByRole('button', { name: 'Use another email' }, { timeout: 5000 }),
    )
    expect(router.replace).toHaveBeenCalledWith({
      pathname: '/login',
      query: { mode: 'signup', next: '/es/hub/macro' },
    })
    expect(await screen.findByRole('button', { name: 'Create account' })).toBeInTheDocument()
  })
})

describe('the welcome page form (specs/signup-landing SL-01, SL-04)', () => {
  async function chooseUsername(hasNext: boolean) {
    const assign = vi.fn()
    vi.stubGlobal('location', { ...window.location, assign })
    profile.createProfile.mockResolvedValue({ ok: true, data: { username: 'ana_92' } })
    renderWithIntl(<WelcomePageForm next="/en/hub/macro" hasNext={hasNext} suggestion="ana_92" />)
    await screen.findByLabelText('Username', {}, { timeout: 5000 })
    await userEvent.click(screen.getByRole('checkbox', { name: /I’m 18 or older/ }))
    await userEvent.click(screen.getByRole('button', { name: 'Continue' }))
    await vi.waitFor(() => expect(assign).toHaveBeenCalledOnce())
    vi.unstubAllGlobals()
    return assign.mock.calls[0]?.[0]
  }

  // Through the onboarding first (specs/onboarding OB-01), which ends there.
  it('without a next asked for, lands on the new profile', async () => {
    expect(await chooseUsername(false)).toBe('/en/onboarding?next=%2Fen%2Fuser%2Fana_92')
  })

  it('with one, goes back to it', async () => {
    expect(await chooseUsername(true)).toBe('/en/onboarding?next=%2Fen%2Fhub%2Fmacro')
  })
})
