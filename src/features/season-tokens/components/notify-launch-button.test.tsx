import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { renderWithIntl } from '@/test/render-with-intl'
import { NotifyLaunchButton } from './notify-launch-button'

const state = vi.hoisted(() => ({
  signedIn: true,
  openGate: vi.fn(),
  join: vi.fn(),
}))
vi.mock('@/components/organisms/auth-gate', () => ({
  useAuthGate: () => ({
    requireAccount: (action: string) => {
      if (!state.signedIn) state.openGate(action)
      return state.signedIn
    },
    openGate: state.openGate,
  }),
}))
vi.mock('../actions/join-waitlist.action', () => ({ joinWaitlist: state.join }))

const button = () => screen.getByRole('button', { name: 'Notify me at launch' })

describe('NotifyLaunchButton (specs/season-tokens-banner)', () => {
  beforeEach(() => {
    state.signedIn = true
    state.openGate.mockReset()
    state.join.mockReset()
  })

  it('opens the account modal for a guest, without joining (ST-08)', async () => {
    state.signedIn = false
    renderWithIntl(<NotifyLaunchButton status="guest" />)
    await userEvent.click(button())
    expect(state.openGate).toHaveBeenCalledWith('notify')
    expect(state.join).not.toHaveBeenCalled()
  })

  it("joins, says you're on the list and takes the focus there (ST-09)", async () => {
    let resolve: (value: unknown) => void = () => {}
    state.join.mockReturnValue(new Promise((done) => (resolve = done)))
    renderWithIntl(<NotifyLaunchButton status="open" />)
    await userEvent.click(button())
    expect(button()).toHaveAttribute('aria-disabled', 'true')
    await userEvent.click(button())
    expect(state.join).toHaveBeenCalledTimes(1)
    resolve({ ok: true, data: { joined: true } })
    const confirmation = await screen.findByText("You're on the list")
    expect(screen.queryByRole('button')).not.toBeInTheDocument()
    // The button went away under the focus: it goes to the confirmation, never to the body.
    await vi.waitFor(() => expect(confirmation).toHaveFocus())
  })

  it('starts as on the list when already joined (ST-10)', () => {
    renderWithIntl(<NotifyLaunchButton status="joined" />)
    expect(screen.getByText("You're on the list")).not.toHaveFocus()
    expect(screen.queryByRole('button')).not.toBeInTheDocument()
  })

  it('says it failed and lets you try again (ST-11)', async () => {
    state.join.mockResolvedValue({ ok: false, error: 'api.errors.UNAVAILABLE' })
    renderWithIntl(<NotifyLaunchButton status="open" />)
    await userEvent.click(button())
    expect(await screen.findByRole('alert')).toHaveTextContent("We couldn't add you to the list")
    expect(button()).not.toHaveAttribute('aria-disabled')
  })

  it('opens the account modal when the session ran out (ST-11)', async () => {
    state.join.mockResolvedValue({ ok: false, error: 'api.errors.UNAUTHENTICATED' })
    renderWithIntl(<NotifyLaunchButton status="open" />)
    await userEvent.click(button())
    await vi.waitFor(() => expect(state.openGate).toHaveBeenCalledWith('notify'))
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })

  it('is translated', () => {
    renderWithIntl(<NotifyLaunchButton status="open" />, { locale: 'es' })
    expect(screen.getByRole('button', { name: 'Avísame del lanzamiento' })).toBeInTheDocument()
  })
})
