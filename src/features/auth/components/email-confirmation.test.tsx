import { act, fireEvent, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { renderWithIntl } from '@/test/render-with-intl'
import { CheckEmail, ConfirmEmailStep } from './email-confirmation'
import { RESEND_SECONDS } from './recover-form'

const actions = vi.hoisted(() => ({ confirmEmail: vi.fn(), resendConfirmation: vi.fn() }))
vi.mock('../actions/confirm-email.action', () => ({ confirmEmail: actions.confirmEmail }))
vi.mock('../actions/resend-confirmation.action', () => ({
  resendConfirmation: actions.resendConfirmation,
}))
vi.mock('../actions/request-recovery.action', () => ({ requestRecovery: vi.fn() }))

describe('email confirmation (specs/launch-0104 LA-40 to LA-44)', () => {
  beforeEach(() => vi.clearAllMocks())
  afterEach(() => vi.useRealTimers())

  describe('CheckEmail', () => {
    it('says where the link went, with the focus, and waits a minute to send it again', async () => {
      vi.useFakeTimers()
      // fireEvent: userEvent waits on a real setTimeout(0), which a fake clock never fires.
      const settle = () => act(async () => void (await vi.advanceTimersByTimeAsync(0)))
      actions.resendConfirmation.mockResolvedValue({ ok: true, data: null })
      renderWithIntl(<CheckEmail email="ana@example.com" next="/en/hub/macro" landing="page" />)
      const status = screen.getByRole('status')
      expect(status).toHaveTextContent('We sent a link to ana@example.com.')
      expect(status).toHaveFocus()

      const resend = screen.getByRole('button', { name: 'Send it again' })
      expect(resend).toHaveAttribute('aria-disabled', 'true')
      expect(resend).toHaveTextContent(`Send it again in ${RESEND_SECONDS} s`)
      // The countdown is hidden from it; the wait is said once, as its description.
      expect(resend).toHaveAccessibleDescription(
        'You can send it again a minute after the last one.',
      )
      fireEvent.click(resend)
      await settle()
      expect(actions.resendConfirmation).not.toHaveBeenCalled()

      for (let s = 0; s < RESEND_SECONDS; s++) {
        await act(async () => vi.advanceTimersByTimeAsync(1000))
      }
      expect(resend).not.toHaveAttribute('aria-disabled')
      fireEvent.click(resend)
      await settle()
      expect(actions.resendConfirmation).toHaveBeenCalledWith({
        email: 'ana@example.com',
        next: '/en/hub/macro',
        landing: 'page',
      })
      expect(screen.getByRole('status')).toHaveTextContent('We sent a new link to ana@example.com.')
    })

    it('sends it as it opens from a login before confirming, once', async () => {
      actions.resendConfirmation.mockResolvedValue({ ok: true, data: null })
      renderWithIntl(<CheckEmail email="ana@example.com" next="/en" landing="profile" sendNow />)
      expect(await screen.findByText('We sent a new link to ana@example.com.')).toBeInTheDocument()
      expect(actions.resendConfirmation).toHaveBeenCalledTimes(1)
    })

    it('says too many tries when Supabase refuses another one', async () => {
      actions.resendConfirmation.mockResolvedValue({ ok: false, error: 'auth.errors.rateLimited' })
      renderWithIntl(<CheckEmail email="ana@example.com" next="/en" landing="page" sendNow />)
      expect(await screen.findByRole('alert')).toHaveTextContent('Too many tries')
    })

    it('goes back to the sign up form for another email', async () => {
      const onUseAnother = vi.fn()
      renderWithIntl(
        <CheckEmail
          email="ana@example.com"
          next="/en"
          landing="page"
          onUseAnother={onUseAnother}
        />,
      )
      await userEvent.click(screen.getByRole('button', { name: 'Use another email' }))
      expect(onUseAnother).toHaveBeenCalled()
    })
  })

  describe('ConfirmEmailStep', () => {
    const assign = vi.fn()
    beforeEach(() => {
      vi.stubGlobal('location', { ...window.location, assign })
    })
    afterEach(() => vi.unstubAllGlobals())

    it('spends the link only on Continue, then goes on to the welcome step', async () => {
      actions.confirmEmail.mockResolvedValue({
        ok: true,
        data: { destination: '/en/hub/macro?welcome=1' },
      })
      renderWithIntl(<ConfirmEmailStep next="/en/hub/macro" landing="page" onLogIn={vi.fn()} />)
      expect(screen.getByText('Confirm your email to finish creating your account.')).toBeVisible()
      expect(actions.confirmEmail).not.toHaveBeenCalled()
      await userEvent.click(screen.getByRole('button', { name: 'Continue' }))
      expect(actions.confirmEmail).toHaveBeenCalledTimes(1)
      expect(assign).toHaveBeenCalledWith('/en/hub/macro?welcome=1')
    })

    it('says an expired link, with a new one to the email written, or log in', async () => {
      actions.confirmEmail.mockResolvedValue({ ok: false, error: 'auth.confirm.expired' })
      actions.resendConfirmation.mockResolvedValue({ ok: true, data: null })
      const onLogIn = vi.fn()
      renderWithIntl(<ConfirmEmailStep next="/es/hub/macro" landing="profile" onLogIn={onLogIn} />)
      await userEvent.click(screen.getByRole('button', { name: 'Continue' }))
      const expired = await screen.findByText('This link has expired or was already used')
      expect(expired).toHaveFocus()
      // Read once, by the focus (no role="alert" too).
      expect(expired).not.toHaveAttribute('role')

      await userEvent.click(screen.getByRole('button', { name: 'Send a new link' }))
      expect(await screen.findByText('Enter a valid email')).toBeInTheDocument()
      expect(actions.resendConfirmation).not.toHaveBeenCalled()
      await userEvent.type(screen.getByLabelText('Email'), 'ana@example.com')
      await userEvent.click(screen.getByRole('button', { name: 'Send a new link' }))
      expect(actions.resendConfirmation).toHaveBeenCalledWith({
        email: 'ana@example.com',
        next: '/es/hub/macro',
        landing: 'profile',
      })
      expect(await screen.findByRole('status')).toHaveTextContent('ana@example.com')

      await userEvent.click(screen.getByRole('button', { name: 'Log in' }))
      expect(onLogIn).toHaveBeenCalled()
    })

    it('says when Supabase is down, and stays to try again', async () => {
      actions.confirmEmail.mockResolvedValue({ ok: false, error: 'auth.errors.unavailable' })
      renderWithIntl(<ConfirmEmailStep next="/en" landing="page" onLogIn={vi.fn()} />)
      await userEvent.click(screen.getByRole('button', { name: 'Continue' }))
      expect(await screen.findByRole('alert')).toHaveTextContent('We couldn’t reach Asinko')
      expect(screen.getByRole('button', { name: 'Continue' })).toBeInTheDocument()
    })

    it('speaks Spanish', () => {
      renderWithIntl(<ConfirmEmailStep next="/es" landing="page" onLogIn={vi.fn()} />, {
        locale: 'es',
      })
      expect(screen.getByRole('button', { name: 'Continuar' })).toBeInTheDocument()
    })
  })
})
