import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { AuthGateProvider } from '@/components/organisms/auth-gate'
import { renderWithIntl } from '@/test/render-with-intl'
import { ChangePasswordButton, LogOutButton } from './account-actions'

const action = vi.hoisted(() => ({ sendPasswordEmail: vi.fn() }))
vi.mock('../actions/send-password-email.action', () => action)

beforeEach(() => vi.clearAllMocks())

describe('ChangePasswordButton (specs/profile-menu PM-09)', () => {
  it('sends the email and says so under the button', async () => {
    action.sendPasswordEmail.mockResolvedValue({ ok: true, data: null })
    renderWithIntl(<ChangePasswordButton />)
    await userEvent.click(screen.getByRole('button', { name: 'Change password' }))
    expect(await screen.findByRole('status')).toHaveTextContent(
      'We sent you an email to choose a new password.',
    )
    expect(action.sendPasswordEmail).toHaveBeenCalledTimes(1)
  })

  it('says when it is limited or fails', async () => {
    action.sendPasswordEmail.mockResolvedValueOnce({ ok: false, error: 'api.errors.RATE_LIMITED' })
    renderWithIntl(<ChangePasswordButton />)
    const button = screen.getByRole('button', { name: 'Change password' })
    await userEvent.click(button)
    expect(await screen.findByText(/Too many attempts/)).toBeInTheDocument()
    action.sendPasswordEmail.mockResolvedValueOnce({ ok: false, error: 'api.errors.UNAVAILABLE' })
    await userEvent.click(button)
    expect(await screen.findByText(/couldn’t send the email/)).toBeInTheDocument()
  })
})

describe('LogOutButton (PM-09)', () => {
  it('logs out', async () => {
    const logOut = vi.fn(async () => {})
    renderWithIntl(
      <AuthGateProvider signedIn logOut={logOut}>
        <LogOutButton />
      </AuthGateProvider>,
    )
    await userEvent.click(screen.getByRole('button', { name: 'Log out' }))
    expect(logOut).toHaveBeenCalled()
  })
})
