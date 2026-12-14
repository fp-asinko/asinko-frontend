import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { JoinedProvider } from '@/components/organisms/join'
import { renderWithIntl } from '@/test/render-with-intl'
import { JoinedCount } from './joined-count'
import { MembershipToggle } from './membership-toggle'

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

function renderRows(kind: 'join' | 'follow' = 'join') {
  return renderWithIntl(
    <JoinedProvider>
      <JoinedCount slugs={['macro', 'defi']} />
      <MembershipToggle slug="macro" handle="#macro" kind={kind} />
      <MembershipToggle slug="defi" handle="#defi" kind={kind} />
    </JoinedProvider>,
  )
}

describe('MembershipToggle and JoinedCount', () => {
  beforeEach(() => {
    join.mockReset().mockResolvedValue({ ok: true, data: null })
    leave.mockReset().mockResolvedValue({ ok: true, data: null })
    openGate.mockReset()
  })

  it('joins, counts, and leaves at once without asking, its name saying what shows', async () => {
    renderRows()
    expect(screen.getByText('You haven’t joined any yet')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Join #macro' }))
    expect(join).toHaveBeenCalledWith('macro')
    const joined = screen.getByRole('button', { name: 'Joined #macro' })
    expect(joined).toHaveTextContent('Joined')
    expect(joined).toHaveAccessibleDescription('Leave #macro')
    expect(joined).not.toHaveAttribute('aria-pressed')
    await userEvent.click(screen.getByRole('button', { name: 'Join #defi' }))
    expect(screen.getByText('You joined 2 groups')).toBeInTheDocument()

    await userEvent.click(joined)
    expect(leave).toHaveBeenCalledWith('macro')
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(screen.getByRole('button', { name: 'Join #macro' })).not.toHaveAccessibleDescription()
    expect(screen.getByText('You joined 1 group')).toBeInTheDocument()
  })

  it('says Follow and Following for a person', async () => {
    renderRows('follow')
    await userEvent.click(screen.getByRole('button', { name: 'Follow #macro' }))
    const following = screen.getByRole('button', { name: 'Following #macro' })
    expect(following).toHaveTextContent('Following')
    expect(following).toHaveAccessibleDescription('Unfollow #macro')
  })

  it('goes back and says so when joining fails', async () => {
    join.mockResolvedValue({ ok: false, error: 'api.errors.UNAVAILABLE' })
    renderRows()
    await userEvent.click(screen.getByRole('button', { name: 'Join #macro' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('Could not join')
    expect(screen.getByRole('button', { name: 'Join #macro' })).toBeInTheDocument()
    expect(screen.getByText('You haven’t joined any yet')).toBeInTheDocument()
  })

  it('says it could not save when leaving fails, still a member', async () => {
    leave.mockResolvedValue({ ok: false, error: 'api.errors.UNAVAILABLE' })
    renderRows()
    await userEvent.click(screen.getByRole('button', { name: 'Join #macro' }))
    await userEvent.click(screen.getByRole('button', { name: 'Joined #macro' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('Could not save. Try again.')
    expect(screen.getByRole('button', { name: 'Joined #macro' })).toBeInTheDocument()
  })

  it('opens the account modal when the session is gone', async () => {
    join.mockResolvedValue({ ok: false, error: 'api.errors.UNAUTHENTICATED' })
    renderRows()
    await userEvent.click(screen.getByRole('button', { name: 'Join #macro' }))
    await vi.waitFor(() => expect(openGate).toHaveBeenCalledWith('join'))
  })
})
