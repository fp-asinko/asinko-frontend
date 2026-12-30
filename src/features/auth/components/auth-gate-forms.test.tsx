import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { AuthGateProvider, useAuthGate, type GatedAction } from '@/components/organisms/auth-gate'
import { router } from '@/test/navigation-mock'
import { renderWithIntl } from '@/test/render-with-intl'
import { AuthGateForms } from './auth-gate-forms'
import { FormSkeleton } from './form-skeleton'
import { LogOutButton } from './log-out-button'
import { LoginPageForm, WelcomePageForm } from './page-forms'

vi.mock('@/i18n/navigation', () => import('@/test/navigation-mock'))
const actions = vi.hoisted(() => ({ logIn: vi.fn(), signUp: vi.fn(), logOut: vi.fn() }))
vi.mock('../actions/log-in.action', () => ({ logIn: actions.logIn }))
vi.mock('../actions/sign-up.action', () => ({ signUp: actions.signUp }))
vi.mock('../actions/log-out.action', () => ({ logOut: actions.logOut }))
const profile = vi.hoisted(() => ({ createProfile: vi.fn() }))
vi.mock('../actions/create-profile.action', () => ({ createProfile: profile.createProfile }))
vi.mock('../actions/set-avatar.action', () => ({ setAvatar: vi.fn(), setBanner: vi.fn() }))
// The onboarding's steps travel with the profile's form (specs/onboarding R2-5).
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
const recovery = vi.hoisted(() => ({ requestRecovery: vi.fn() }))
vi.mock('../actions/confirm-email.action', () => ({ confirmEmail: vi.fn() }))
const resend = vi.hoisted(() => ({ resendConfirmation: vi.fn() }))
vi.mock('../actions/resend-confirmation.action', () => ({
  resendConfirmation: resend.resendConfirmation,
}))
vi.mock('../actions/request-recovery.action', () => ({
  requestRecovery: recovery.requestRecovery,
}))
const reset = vi.hoisted(() => ({ resetPassword: vi.fn() }))
vi.mock('../actions/reset-password.action', () => ({ resetPassword: reset.resetPassword }))
vi.mock('@/components/organisms/toaster/notify', () => ({ notify: vi.fn() }))

function OpenLogIn({ action = 'login' }: { action?: GatedAction }) {
  const { openGate } = useAuthGate()
  return (
    <button type="button" onClick={() => openGate(action)}>
      Open
    </button>
  )
}

/** Back from the email's link: the page opens "Choose a new password" in the modal (§ 12). */
function openFromTheEmail(hasRecoveryLink = true) {
  window.history.pushState({}, '', '/en/hub/macro?reset=1')
  renderWithIntl(
    <AuthGateProvider signedIn={false} forms={<AuthGateForms hasRecoveryLink={hasRecoveryLink} />}>
      <p>page</p>
    </AuthGateProvider>,
  )
}

/** The onboarding shows in the modal (specs/onboarding OB-01 rev. 2, R3-1); its end closes it. */
async function finishTheOnboarding() {
  expect(
    await screen.findByRole('heading', { name: 'Tell us about you' }, { timeout: 5000 }),
  ).toBeInTheDocument()
  expect(router.push).not.toHaveBeenCalled()
  // The steps fail to load here: each one still goes on, in your name's order (questions, people,
  // groups: without an identity, REAL).
  await userEvent.click(screen.getByRole('button', { name: 'Continue' }))
  await screen.findByRole('heading', { name: 'People who get it right' })
  await userEvent.click(screen.getByRole('button', { name: 'Skip for now' }))
  await screen.findByRole('heading', { name: 'Join your groups' })
  await userEvent.click(screen.getByRole('button', { name: 'Skip for now' }))
  await vi.waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
}

async function logInThroughTheModal(action?: GatedAction) {
  renderWithIntl(
    <AuthGateProvider signedIn={false} forms={<AuthGateForms />}>
      <OpenLogIn action={action} />
    </AuthGateProvider>,
  )
  await userEvent.click(screen.getByRole('button', { name: 'Open' }))
  // An action opens the invitation first; Log in from there.
  if (action) await userEvent.click(await screen.findByRole('button', { name: 'Log in' }))
  await userEvent.type(await screen.findByLabelText('Email', {}, { timeout: 5000 }), 'a@b.co')
  await userEvent.type(screen.getByLabelText('Password'), 'secret')
  await userEvent.click(screen.getByRole('button', { name: 'Log in' }))
}

describe('the forms in the modal (specs/auth AU-01, AU-02, AU-11)', () => {
  beforeEach(() => vi.clearAllMocks())

  it('closes the modal once logged in: the page is already rendered with the session', async () => {
    actions.logIn.mockResolvedValue({ ok: true, data: { needsProfile: false } })
    await logInThroughTheModal()
    await vi.waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
    expect(router.push).not.toHaveBeenCalled()
  })

  it('goes on to the second step in the same modal, from the suggested username (AU-11)', async () => {
    actions.logIn.mockResolvedValue({
      ok: true,
      data: { needsProfile: true, suggestion: 'ana_perez' },
    })
    await logInThroughTheModal()
    expect(
      await screen.findByRole('dialog', { name: 'Complete your profile' }, { timeout: 5000 }),
    ).toBeInTheDocument()
    expect(await screen.findByLabelText('Username', {}, { timeout: 5000 })).toHaveValue('ana_perez')
    expect(router.push).not.toHaveBeenCalled()
  })

  it('sends the confirmation again from an unconfirmed login, in the same modal (specs/launch-0104 LA-44)', async () => {
    actions.logIn.mockResolvedValue({ ok: false, error: 'auth.errors.emailNotConfirmed' })
    resend.resendConfirmation.mockResolvedValue({ ok: true, data: null })
    await logInThroughTheModal()
    await userEvent.click(await screen.findByRole('button', { name: 'Send it again' }))
    expect(
      await screen.findByRole('dialog', { name: 'Check your email' }, { timeout: 5000 }),
    ).toBeInTheDocument()
    expect(await screen.findByRole('status')).toHaveTextContent('a@b.co')
    await vi.waitFor(() =>
      expect(resend.resendConfirmation).toHaveBeenCalledWith(
        expect.objectContaining({ email: 'a@b.co' }),
      ),
    )
  })

  async function welcome(action?: GatedAction) {
    actions.logIn.mockResolvedValue({ ok: true, data: { needsProfile: true, suggestion: 'ana' } })
    profile.createProfile.mockResolvedValue({ ok: true, data: { username: 'ana_92' } })
    await logInThroughTheModal(action)
    await screen.findByLabelText('Username', {}, { timeout: 5000 })
    await userEvent.click(screen.getByRole('checkbox', { name: /I’m 18 or older/ }))
    await userEvent.click(screen.getByRole('button', { name: 'Continue' }))
    await finishTheOnboarding()
  }

  it('with nothing pending, goes through the onboarding in the modal to the new profile (specs/signup-landing SL-01)', async () => {
    await welcome()
    expect(router.push).toHaveBeenCalledExactlyOnceWith('/user/ana_92')
    expect(router.refresh).not.toHaveBeenCalled()
  })

  it('after an action, goes through the onboarding in the modal and stays on the page (SL-03, specs/onboarding OB-01)', async () => {
    window.history.pushState({}, '', '/en/hub/macro?sort=top')
    await welcome('vote-post')
    expect(router.push).not.toHaveBeenCalled()
    expect(router.refresh).toHaveBeenCalledOnce()
    window.history.pushState({}, '', '/')
  })

  it('closing the modal in the onboarding ends it too, and goes on as Finish (specs/onboarding D-09)', async () => {
    const { finishOnboarding } = await import('../onboarding/actions/finish-onboarding.action')
    actions.logIn.mockResolvedValue({ ok: true, data: { needsProfile: true, suggestion: 'ana' } })
    profile.createProfile.mockResolvedValue({ ok: true, data: { username: 'ana_92' } })
    await logInThroughTheModal()
    await screen.findByLabelText('Username', {}, { timeout: 5000 })
    await userEvent.click(screen.getByRole('checkbox', { name: /I’m 18 or older/ }))
    await userEvent.click(screen.getByRole('button', { name: 'Continue' }))
    await screen.findByRole('heading', { name: 'Tell us about you' }, { timeout: 5000 })
    await userEvent.keyboard('{Escape}')
    await vi.waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
    expect(finishOnboarding).toHaveBeenCalledOnce()
    expect(router.push).toHaveBeenCalledExactlyOnceWith('/user/ana_92')
  })

  it.each([
    ['profile', true],
    ['1', false],
  ])(
    'back from Google with ?welcome=%s, ends where its sign-up began (SL-05)',
    async (mark, toProfile) => {
      window.history.pushState({}, '', `/en/hub/macro?welcome=${mark}`)
      profile.createProfile.mockResolvedValue({ ok: true, data: { username: 'ana_92' } })
      renderWithIntl(
        <AuthGateProvider signedIn needsProfile forms={<AuthGateForms />}>
          <p>Page</p>
        </AuthGateProvider>,
      )
      await screen.findByLabelText('Username', {}, { timeout: 5000 })
      expect(window.location.search).toBe('')
      await userEvent.type(screen.getByLabelText('Username'), 'ana_92')
      await userEvent.click(screen.getByRole('checkbox', { name: /I’m 18 or older/ }))
      await userEvent.click(screen.getByRole('button', { name: 'Continue' }))
      await finishTheOnboarding()
      window.history.pushState({}, '', '/')
      if (toProfile) expect(router.push).toHaveBeenCalledExactlyOnceWith('/user/ana_92')
      else expect(router.refresh).toHaveBeenCalledOnce()
    },
  )

  it('asks for the recovery email in the same modal, with the email written (password-recovery PR-01, PR-02)', async () => {
    recovery.requestRecovery.mockResolvedValue({ ok: true, data: null })
    renderWithIntl(
      <AuthGateProvider signedIn={false} forms={<AuthGateForms />}>
        <OpenLogIn />
      </AuthGateProvider>,
    )
    await userEvent.click(screen.getByRole('button', { name: 'Open' }))
    await userEvent.type(
      await screen.findByLabelText('Email', {}, { timeout: 5000 }),
      'ana@example.com',
    )
    await userEvent.click(screen.getByRole('button', { name: 'Forgot your password?' }))

    const dialog = await screen.findByRole('dialog', { name: 'Reset your password' })
    expect(dialog).toHaveAttribute('data-view', 'recover')
    const recoverEmail = await screen.findByLabelText('Email', {}, { timeout: 5000 })
    expect(recoverEmail).toHaveValue('ana@example.com')
    // The button that switched it left with the log in form: the email takes the focus (PR-16).
    await vi.waitFor(() => expect(recoverEmail).toHaveFocus())
    // About the account it has: no other provider, and no switch to sign up.
    expect(screen.queryByRole('link', { name: /Google/ })).toBeNull()
    expect(screen.queryByRole('button', { name: 'Create an account' })).toBeNull()

    await userEvent.click(screen.getByRole('button', { name: 'Send link' }))
    expect(recovery.requestRecovery).toHaveBeenCalledWith({ email: 'ana@example.com', next: '/' })

    await userEvent.click(screen.getByRole('button', { name: 'Back to log in' }))
    expect(await screen.findByRole('dialog', { name: 'Log in to Asinko' })).toBeInTheDocument()
    const loginEmail = await screen.findByLabelText('Email', {}, { timeout: 5000 })
    await vi.waitFor(() => expect(loginEmail).toHaveFocus())
  })

  it('chooses the new password in the modal and closes over the same page (password-recovery PR-06, PR-07)', async () => {
    reset.resetPassword.mockResolvedValue({
      ok: true,
      data: { needsProfile: false, suggestion: null },
    })
    openFromTheEmail()
    await userEvent.type(
      await screen.findByLabelText('New password', {}, { timeout: 5000 }),
      'a-new-password',
    )
    await userEvent.click(screen.getByRole('button', { name: 'Save password' }))
    await vi.waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
    expect(reset.resetPassword).toHaveBeenCalledWith({ password: 'a-new-password' })
    expect(router.replace).not.toHaveBeenCalled()
    expect(window.location.search).toBe('')
  })

  it('goes on to the username for an account without one, then the onboarding in the modal, staying on the page (PR-10, signup-landing SL-08)', async () => {
    reset.resetPassword.mockResolvedValue({
      ok: true,
      data: { needsProfile: true, suggestion: 'ana_perez' },
    })
    profile.createProfile.mockResolvedValue({ ok: true, data: { username: 'ana_perez' } })
    openFromTheEmail()
    await userEvent.type(
      await screen.findByLabelText('New password', {}, { timeout: 5000 }),
      'a-new-password',
    )
    await userEvent.click(screen.getByRole('button', { name: 'Save password' }))
    expect(await screen.findByLabelText('Username', {}, { timeout: 5000 })).toHaveValue('ana_perez')
    await userEvent.click(screen.getByRole('checkbox', { name: /I’m 18 or older/ }))
    await userEvent.click(screen.getByRole('button', { name: 'Continue' }))
    await finishTheOnboarding()
    expect(router.push).not.toHaveBeenCalled()
    expect(router.refresh).toHaveBeenCalledOnce()
    window.history.pushState({}, '', '/')
  })

  it('says a missing link at once and asks for a new one in the modal, the email empty (PR-08)', async () => {
    openFromTheEmail(false)
    expect(
      await screen.findByText(
        'This link expired or was already used. Ask for a new one.',
        {},
        { timeout: 5000 },
      ),
    ).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Get a new link' }))
    expect(screen.getByRole('dialog', { name: 'Reset your password' })).toBeInTheDocument()
    expect(await screen.findByLabelText('Email', {}, { timeout: 5000 })).toHaveValue('')
  })

  it('is nothing outside the modal', () => {
    const { container } = renderWithIntl(<AuthGateForms />)
    expect(container).toBeEmptyDOMElement()
  })
})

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

describe('LogOutButton (AU-11)', () => {
  it('logs out and goes to the Home', async () => {
    actions.logOut.mockResolvedValue({ ok: true, data: null })
    renderWithIntl(<LogOutButton />)
    await userEvent.click(screen.getByRole('button', { name: 'Log out' }))
    await vi.waitFor(() => expect(router.replace).toHaveBeenCalledWith('/'))
    expect(actions.logOut).toHaveBeenCalledOnce()
  })
})

describe('FormSkeleton', () => {
  it('keeps the place of each field and the button, hidden from screen readers', () => {
    const { container } = renderWithIntl(<FormSkeleton fields={3} />)
    const skeleton = container.firstElementChild!
    expect(skeleton).toHaveAttribute('aria-hidden', 'true')
    expect(skeleton.children).toHaveLength(4)
  })
})
