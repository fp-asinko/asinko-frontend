import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useEffect } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { renderWithIntl } from '@/test/render-with-intl'
import { AuthGateProvider, useAuthGate, useGateDialog, type GatedAction } from './auth-gate'

function Upvote({ onVote, action = 'vote-post' }: { onVote: () => void; action?: GatedAction }) {
  const { requireAccount } = useAuthGate()
  return (
    <button type="button" onClick={() => requireAccount(action) && onVote()}>
      Upvote
    </button>
  )
}

/** Stands in for the auth feature's forms: shows which one the modal asks for. */
function Forms() {
  const dialog = useGateDialog()
  return <p>{`form:${dialog?.view}`}</p>
}

function renderGate(signedIn: boolean, action?: GatedAction, needsProfile = false) {
  const onVote = vi.fn()
  renderWithIntl(
    <AuthGateProvider signedIn={signedIn} needsProfile={needsProfile} forms={<Forms />}>
      <Upvote onVote={onVote} action={action} />
    </AuthGateProvider>,
  )
  return onVote
}

describe('AuthGate', () => {
  it('lets the action through with a session, without any modal (G-11)', async () => {
    const onVote = renderGate(true)
    await userEvent.click(screen.getByRole('button', { name: 'Upvote' }))
    expect(onVote).toHaveBeenCalledOnce()
    expect(screen.queryByRole('dialog')).toBeNull()
  })

  it('stops the action and opens the modal that says what it was for (G-04, G-05)', async () => {
    const onVote = renderGate(false)
    await userEvent.click(screen.getByRole('button', { name: 'Upvote' }))
    expect(onVote).not.toHaveBeenCalled()
    const dialog = await screen.findByRole('dialog', { name: 'Vote to make your take count' })
    expect(dialog).toHaveAccessibleDescription(
      'Asinko is where calls get a public, verifiable track record.',
    )
  })

  it('opens each form in the same modal, and switches between them (specs/auth AU-01)', async () => {
    renderGate(false)
    await userEvent.click(screen.getByRole('button', { name: 'Upvote' }))
    await userEvent.click(await screen.findByRole('button', { name: 'Log in' }))
    expect(screen.getByRole('dialog', { name: 'Log in to Asinko' })).toHaveAttribute(
      'data-view',
      'login',
    )
    expect(screen.getByText('form:login')).toBeInTheDocument()

    await userEvent.click(screen.getByRole('button', { name: 'Create an account' }))
    expect(screen.getByRole('dialog', { name: 'Join Asinko' })).toBeInTheDocument()
    expect(screen.getByText('form:signup')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Log in' }))
    expect(screen.getByText('form:login')).toBeInTheDocument()
  })

  it('shows the recovery view without other providers, and goes back to log in (password-recovery PR-01)', async () => {
    function RecoverForms() {
      const dialog = useGateDialog()
      return dialog?.view === 'login' ? (
        <button type="button" onClick={() => dialog.setView('recover')}>
          Forgot
        </button>
      ) : (
        <p>{`form:${dialog?.view}`}</p>
      )
    }
    renderWithIntl(
      <AuthGateProvider signedIn={false} forms={<RecoverForms />}>
        <Upvote onVote={vi.fn()} action="login" />
      </AuthGateProvider>,
    )
    await userEvent.click(screen.getByRole('button', { name: 'Upvote' }))
    await userEvent.click(await screen.findByRole('button', { name: 'Forgot' }))

    const dialog = screen.getByRole('dialog', { name: 'Reset your password' })
    expect(dialog).toHaveAttribute('data-view', 'recover')
    expect(dialog).toHaveAccessibleDescription(
      'Enter your account’s email and we’ll send you a link to choose a new password.',
    )
    expect(within(dialog).queryByRole('link', { name: /Google/ })).toBeNull()
    expect(within(dialog).queryByRole('button', { name: 'Create an account' })).toBeNull()

    await userEvent.click(within(dialog).getByRole('button', { name: 'Back to log in' }))
    expect(screen.getByRole('dialog', { name: 'Log in to Asinko' })).toBeInTheDocument()
  })

  it('opens straight on the form for Log in and Sign up', async () => {
    renderGate(false, 'signup')
    await userEvent.click(screen.getByRole('button', { name: 'Upvote' }))
    expect(await screen.findByText('form:signup')).toBeInTheDocument()
  })

  it('names each action in the modal title', async () => {
    renderGate(false, 'join')
    await userEvent.click(screen.getByRole('button', { name: 'Upvote' }))
    expect(
      await screen.findByRole('dialog', { name: 'Join Asinko to join communities' }),
    ).toBeInTheDocument()
  })

  it('closes with Escape and gives the focus back to the control that opened it (G-06)', async () => {
    renderGate(false)
    const upvote = screen.getByRole('button', { name: 'Upvote' })
    await userEvent.click(upvote)
    await screen.findByRole('dialog')

    await userEvent.keyboard('{Escape}')
    await vi.waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
    expect(upvote).toHaveFocus()
  })

  it('closes with its translated close button', async () => {
    renderGate(false)
    await userEvent.click(screen.getByRole('button', { name: 'Upvote' }))
    await userEvent.click(await screen.findByRole('button', { name: 'Close' }))
    await vi.waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
  })

  it('keeps the action and the page to come back to after logging in (G-09)', async () => {
    window.history.pushState({}, '', '/en?filter=polls')
    renderGate(false, 'vote-poll')
    await userEvent.click(screen.getByRole('button', { name: 'Upvote' }))
    const dialog = await screen.findByRole('dialog')
    expect(dialog).toHaveAttribute('data-action', 'vote-poll')
    expect(dialog).toHaveAttribute('data-next', '/en?filter=polls')
  })

  it('offers Google back to this page, and no other network (specs/auth AU-10, AU-12)', async () => {
    window.history.pushState({}, '', '/en/hub/macro')
    renderGate(false)
    await userEvent.click(screen.getByRole('button', { name: 'Upvote' }))
    const dialog = await screen.findByRole('dialog')
    expect(dialog.querySelector('[aria-hidden] [role="img"]')).not.toBeNull()
    expect(within(dialog).getByRole('link', { name: 'Continue with Google' })).toHaveAttribute(
      'href',
      // A vote is pending: a new account comes back to this page (specs/signup-landing SL-03).
      '/auth/google?next=%2Fen%2Fhub%2Fmacro&landing=page',
    )
    expect(
      within(dialog).queryByRole('button', { name: /Reddit|Instagram|Continue with X/ }),
    ).toBeNull()
  })

  it('shows an account without a username its second step in the modal (specs/auth AU-11)', async () => {
    const onVote = renderGate(false, 'vote-post', true)
    await userEvent.click(screen.getByRole('button', { name: 'Upvote' }))
    expect(onVote).not.toHaveBeenCalled()
    expect(await screen.findByRole('dialog', { name: 'Complete your profile' })).toHaveAttribute(
      'data-view',
      'profile',
    )
    expect(screen.getByText('form:profile')).toBeInTheDocument()
    // No way to switch, and no other provider: the account exists already.
    expect(screen.queryByRole('link', { name: 'Continue with Google' })).toBeNull()
  })

  it('opens the second step by itself back from Google, and clears the mark (design.md § 12)', async () => {
    window.history.pushState({}, '', '/en/hub/macro?sort=new&welcome=1')
    renderGate(false, 'vote-post', true)
    expect(await screen.findByRole('dialog', { name: 'Complete your profile' })).toBeInTheDocument()
    expect(window.location.search).toBe('?sort=new')
  })

  it('opens "Choose a new password" back from the email, alone, and clears the mark (password-recovery § 12)', async () => {
    window.history.pushState({}, '', '/en/hub/macro?sort=new&reset=1')
    renderGate(false)
    const dialog = await screen.findByRole('dialog', { name: 'Choose a new password' })
    expect(dialog).toHaveAttribute('data-view', 'reset')
    // Back to the same page, without the mark (PR-07).
    expect(dialog).toHaveAttribute('data-next', '/en/hub/macro?sort=new')
    expect(dialog).toHaveAccessibleDescription(
      'You’ll stay logged in here, and we’ll log you out on your other devices.',
    )
    expect(screen.getByText('form:reset')).toBeInTheDocument()
    // Only its form: no other provider, no switching, no way back to log in.
    expect(within(dialog).queryByRole('link', { name: /Google/ })).toBeNull()
    expect(within(dialog).queryByRole('button', { name: 'Back to log in' })).toBeNull()
    // The mark leaves at once, before a Server Action renders the page again.
    expect(window.location.search).toBe('?sort=new')
  })

  it('opens "Confirm your email" back from its link, alone, and clears the mark (specs/launch-0104 LA-42)', async () => {
    window.history.pushState({}, '', '/en/hub/macro?sort=new&confirm=1')
    renderGate(false)
    const dialog = await screen.findByRole('dialog', { name: 'Confirm your email' })
    expect(dialog).toHaveAttribute('data-view', 'confirm')
    expect(dialog).toHaveAttribute('data-next', '/en/hub/macro?sort=new')
    expect(screen.getByText('form:confirm')).toBeInTheDocument()
    expect(within(dialog).queryByRole('link', { name: /Google/ })).toBeNull()
    expect(window.location.search).toBe('?sort=new')
  })

  it('shares the viewer avatar and username only with a session (FC-24)', () => {
    function Name() {
      const { viewerAvatar, viewerName } = useAuthGate()
      return <p>{`${viewerAvatar ?? 'nobody'} ${viewerName ?? 'unnamed'}`}</p>
    }
    const { unmount } = renderWithIntl(
      <AuthGateProvider signedIn viewerAvatar="maria" viewerName="maria_r">
        <Name />
      </AuthGateProvider>,
    )
    expect(screen.getByText('maria maria_r')).toBeInTheDocument()
    unmount()
    renderWithIntl(
      <AuthGateProvider signedIn={false} viewerAvatar="maria" viewerName="maria_r">
        <Name />
      </AuthGateProvider>,
    )
    expect(screen.getByText('nobody unnamed')).toBeInTheDocument()
  })

  describe('the onboarding view (specs/onboarding R2-1)', () => {
    /** Stands in for the onboarding: its own title, and closing skips it (D-09). */
    function Onboarding({ onSkip }: { onSkip: () => void }) {
      const dialog = useGateDialog()
      const set = dialog?.setCloseHandler
      const close = dialog?.close
      useEffect(() => {
        if (dialog?.view !== 'onboarding' || !set || !close) return
        set(() => {
          onSkip()
          close()
        })
        return () => set(null)
      }, [dialog?.view, set, close, onSkip])
      return <p>{`form:${dialog?.view}:${dialog?.onboardingStart}:${dialog?.action}`}</p>
    }

    function OpenOnboarding() {
      const { openOnboarding } = useAuthGate()
      return (
        <button type="button" onClick={() => openOnboarding('people')}>
          Find people
        </button>
      )
    }

    function renderOnboarding() {
      const onSkip = vi.fn()
      renderWithIntl(
        <AuthGateProvider signedIn forms={<Onboarding onSkip={onSkip} />}>
          <OpenOnboarding />
        </AuthGateProvider>,
      )
      return onSkip
    }

    it('opens on the asked step, wider, without the account header nor providers (OB-13)', async () => {
      renderOnboarding()
      await userEvent.click(screen.getByRole('button', { name: 'Find people' }))
      const dialog = await screen.findByRole('dialog')
      expect(within(dialog).getByText('form:onboarding:people:onboarding')).toBeInTheDocument()
      expect(dialog).toHaveAttribute('data-view', 'onboarding')
      // Named before its steps bring their title (R2-3).
      expect(dialog).toHaveAccessibleName('Get started')
      expect(dialog.className).toContain('md:max-w-xl')
      expect(within(dialog).queryByRole('link', { name: /Google/ })).toBeNull()
    })

    it('runs the view’s handler when closed, and closes after it (D-09)', async () => {
      const onSkip = renderOnboarding()
      await userEvent.click(screen.getByRole('button', { name: 'Find people' }))
      await screen.findByRole('dialog')
      await userEvent.keyboard('{Escape}')
      expect(onSkip).toHaveBeenCalledOnce()
      await vi.waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
    })
  })
})
