import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { JoinedProvider } from '@/components/organisms/join'
import { renderWithIntl } from '@/test/render-with-intl'
import { MembershipRow } from './membership-row'

const { join, leave, openGate } = vi.hoisted(() => ({
  join: vi.fn(),
  leave: vi.fn(),
  openGate: vi.fn(),
}))
vi.mock('@/lib/communities/join-community.action', () => ({ joinCommunity: join }))
vi.mock('@/lib/communities/leave-community.action', () => ({ leaveCommunity: leave }))
vi.mock('@/components/organisms/auth-gate', () => ({
  useAuthGate: () => ({ openGate, requireAccount: () => true }),
}))

function renderRow(kind: 'join' | 'follow' = 'join') {
  const handle = kind === 'join' ? '#macro' : '@maria'
  return renderWithIntl(
    <JoinedProvider>
      <ul>
        <MembershipRow slug="macro" handle={handle} kind={kind} avatar={<span />}>
          <span>{handle}</span> <span>Rates and the Fed</span>
        </MembershipRow>
      </ul>
    </JoinedProvider>,
  )
}

describe('MembershipRow (specs/onboarding OB3-11, OB3-15)', () => {
  beforeEach(() => {
    join.mockReset().mockResolvedValue({ ok: true, data: null })
    leave.mockReset().mockResolvedValue({ ok: true, data: null })
    openGate.mockReset()
  })

  it('is one toggle button for the whole row, its lines as the description', () => {
    renderRow()
    const row = screen.getByRole('button', { name: 'Join #macro' })
    expect(row).toHaveAttribute('aria-pressed', 'false')
    expect(row).toHaveAccessibleDescription('#macro Rates and the Fed')
    expect(row).toHaveTextContent('Join')
    expect(screen.queryByRole('link')).toBeNull()
  })

  it('joins and leaves at once, pressed and saying Joined', async () => {
    renderRow()
    const row = screen.getByRole('button', { name: 'Join #macro' })
    await userEvent.click(row)
    expect(join).toHaveBeenCalledWith('macro')
    expect(row).toHaveAttribute('aria-pressed', 'true')
    expect(row).toHaveTextContent('Joined')

    await userEvent.click(row)
    expect(leave).toHaveBeenCalledWith('macro')
    expect(row).toHaveAttribute('aria-pressed', 'false')
  })

  it('goes back and says so when joining fails', async () => {
    join.mockResolvedValue({ ok: false, error: 'api.errors.UNAVAILABLE' })
    renderRow()
    const row = screen.getByRole('button', { name: 'Join #macro' })
    await userEvent.click(row)
    expect(await screen.findByRole('alert')).toHaveTextContent('Could not join the community.')
    expect(row).toHaveAttribute('aria-pressed', 'false')
  })

  it('says it could not save when leaving fails, still pressed', async () => {
    leave.mockResolvedValue({ ok: false, error: 'api.errors.UNAVAILABLE' })
    renderRow()
    const row = screen.getByRole('button', { name: 'Join #macro' })
    await userEvent.click(row)
    await userEvent.click(row)
    expect(await screen.findByRole('alert')).toHaveTextContent('Could not save. Try again.')
    expect(row).toHaveAttribute('aria-pressed', 'true')
  })

  it('opens the account modal without a session', async () => {
    join.mockResolvedValue({ ok: false, error: 'api.errors.UNAUTHENTICATED' })
    renderRow()
    await userEvent.click(screen.getByRole('button', { name: 'Join #macro' }))
    await vi.waitFor(() => expect(openGate).toHaveBeenCalledWith('join'))
    expect(screen.queryByRole('alert')).toBeNull()
  })

  it('follows a person, saying Following', async () => {
    renderRow('follow')
    const row = screen.getByRole('button', { name: 'Follow @maria' })
    await userEvent.click(row)
    expect(row).toHaveAttribute('aria-pressed', 'true')
    expect(row).toHaveTextContent('Following')
  })
})
