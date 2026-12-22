import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { AuthGateProvider } from '@/components/organisms/auth-gate'
import { JoinedProvider } from '@/components/organisms/join'
import { router } from '@/test/navigation-mock'
import { renderWithIntl } from '@/test/render-with-intl'
import type { CommunityPage } from '../communities.types'
import { CommunityActions } from './community-actions'

vi.mock('@/i18n/navigation', () => import('@/test/navigation-mock'))
const actions = vi.hoisted(() => ({
  joinCommunity: vi.fn(),
  leaveCommunity: vi.fn(),
}))
vi.mock('@/lib/communities/join-community.action', () => ({ joinCommunity: actions.joinCommunity }))
vi.mock('@/lib/communities/leave-community.action', () => ({
  leaveCommunity: actions.leaveCommunity,
}))

function renderActions(
  membership: CommunityPage['viewerMembership'],
  { signedIn = true, appearance }: { signedIn?: boolean; appearance?: 'pill' | 'check' } = {},
) {
  renderWithIntl(
    <AuthGateProvider signedIn={signedIn}>
      <JoinedProvider>
        <CommunityActions
          slug="macro"
          handle="#macro"
          membership={membership}
          appearance={appearance}
        />
      </JoinedProvider>
    </AuthGateProvider>,
  )
}

describe('CommunityActions (specs/community-pages CP-05, CP-06)', () => {
  beforeEach(() => vi.clearAllMocks())

  it('offers to join when not a member', () => {
    renderActions(null)
    expect(screen.getByRole('button', { name: 'Join #macro' })).toBeInTheDocument()
  })

  it('becomes "Joined" after joining, without a star (specs/header-actions HA-02)', async () => {
    actions.joinCommunity.mockResolvedValue({ ok: true, data: { memberCount: 1205 } })
    renderActions(null)
    await userEvent.click(screen.getByRole('button', { name: 'Join #macro' }))
    expect(screen.getByRole('button', { name: /Joined/ })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /favorites/ })).toBeNull()
    await waitFor(() => expect(router.refresh).toHaveBeenCalled())
  })

  it('asks before leaving and leaves only after confirming (security.md § 7)', async () => {
    actions.leaveCommunity.mockResolvedValue({ ok: true, data: null })
    renderActions('MEMBER')
    await userEvent.click(screen.getByRole('button', { name: /Joined/ }))
    const dialog = await screen.findByRole('dialog', { name: 'Leave #macro?' })
    expect(dialog).toHaveTextContent('You will stop seeing its posts in Following.')
    expect(actions.leaveCommunity).not.toHaveBeenCalled()

    await userEvent.click(screen.getByRole('button', { name: 'Leave' }))
    expect(actions.leaveCommunity).toHaveBeenCalledWith('macro')
    expect(await screen.findByRole('button', { name: 'Join #macro' })).toBeInTheDocument()
  })

  it('keeps the membership when leaving is cancelled', async () => {
    renderActions('MEMBER')
    await userEvent.click(screen.getByRole('button', { name: /Joined/ }))
    await userEvent.click(await screen.findByRole('button', { name: 'Cancel' }))
    expect(actions.leaveCommunity).not.toHaveBeenCalled()
    expect(screen.getByRole('button', { name: /Joined/ })).toBeInTheDocument()
  })

  it('comes back as a member with a message when leaving fails', async () => {
    actions.leaveCommunity.mockResolvedValue({ ok: false, error: 'api.errors.UNAVAILABLE' })
    renderActions('MEMBER')
    await userEvent.click(screen.getByRole('button', { name: /Joined/ }))
    await userEvent.click(await screen.findByRole('button', { name: 'Leave' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('Could not save. Try again.')
    expect(screen.getByRole('button', { name: /Joined/ })).toBeInTheDocument()
  })

  it('tells a principal moderator why there is no way to leave', () => {
    renderActions('PRINCIPAL_MODERATOR')
    expect(screen.getByText('Moderator')).toBeInTheDocument()
    expect(screen.getByText(/Transfer the role to be able to leave/)).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /Joined/ })).toBeNull()
  })

  it('shows the membership as a check in a header, and still asks before leaving (HA-01b)', async () => {
    renderActions('MEMBER', { appearance: 'check' })
    const check = screen.getByRole('button', { name: 'Member. Leave #macro' })
    expect(check).not.toHaveTextContent('Joined')
    await userEvent.click(check)
    expect(await screen.findByRole('dialog', { name: 'Leave #macro?' })).toBeInTheDocument()
  })

  it("shows a principal moderator's check, which says why it cannot leave when tapped (HA-01b)", async () => {
    renderActions('PRINCIPAL_MODERATOR', { appearance: 'check' })
    const check = screen.getByRole('button', {
      name: 'Moderator. Transfer the role to be able to leave.',
    })
    expect(screen.getByRole('status')).toBeEmptyDOMElement()
    await userEvent.click(check)
    expect(check).toHaveAttribute('aria-expanded', 'true')
    expect(screen.getByRole('status')).toHaveTextContent('Transfer the role to be able to leave.')
    expect(screen.queryByRole('dialog')).toBeNull()
    await userEvent.tab()
    expect(screen.getByRole('status')).toBeEmptyDOMElement()
  })

  it('still offers to join in a header when not a member', () => {
    renderActions(null, { appearance: 'check' })
    expect(screen.getByRole('button', { name: 'Join #macro' })).toBeInTheDocument()
  })

  it('opens the account modal to join without a session', async () => {
    renderActions(null, { signedIn: false })
    await userEvent.click(screen.getByRole('button', { name: 'Join #macro' }))
    expect(
      await screen.findByRole('dialog', { name: 'Join Asinko to join communities' }),
    ).toBeInTheDocument()
    expect(actions.joinCommunity).not.toHaveBeenCalled()
  })
})
