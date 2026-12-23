import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { renderWithIntl } from '@/test/render-with-intl'
import { EDIT_WIDGETS_EVENT, EditWidgetsContext } from '../moderation-context'
import { CommunityAbout } from './community-about'
import { GROUP } from './widgets.fixture'
vi.mock('@/i18n/navigation', () => import('@/test/navigation-mock'))
vi.mock('@/lib/communities/join-community.action', () => ({ joinCommunity: vi.fn() }))
vi.mock('@/lib/communities/leave-community.action', () => ({ leaveCommunity: vi.fn() }))
vi.mock('@/lib/communities/set-favorite.action', () => ({ setFavorite: vi.fn() }))

const RULES_TEXT = '1. Be kind.\n2. No spam.'

describe('CommunityAbout (specs/community-widgets CW-05)', () => {
  it('says what the group is, when it was created, its members and that it is public', () => {
    renderWithIntl(
      <CommunityAbout page={GROUP} idPrefix="x" action={<button type="button">Edit</button>} />,
    )
    const about = screen.getByRole('region', { name: 'Trading on-chain' })
    expect(about).toHaveTextContent('Flows of wallets, exchanges and whales.')
    expect(about).toHaveTextContent('Created Jun 3, 2026')
    expect(about).toHaveTextContent('1,204 members')
    expect(about).toHaveTextContent('Public')
    expect(within(about).getByRole('button', { name: 'Edit' })).toBeInTheDocument()
  })

  it('shows its rules and its website, leading to it in a new tab (PO, 2026-11-09)', () => {
    renderWithIntl(
      <CommunityAbout
        page={{
          ...GROUP,
          rules: '1. Be kind.\n2. No spam.',
          mainUrl: { url: 'https://example.com/club', domain: 'example.com' },
        }}
        idPrefix="x"
      />,
    )
    const rules = screen.getByRole('region', { name: 'Rules' })
    expect(rules).toHaveTextContent('1. Be kind. 2. No spam.')
    const site = screen.getByRole('link', { name: 'example.com (opens in a new tab)' })
    expect(site).toHaveAttribute('href', 'https://example.com/club')
    expect(site).toHaveAttribute('target', '_blank')
    expect(site).toHaveAttribute('rel', 'noopener noreferrer nofollow ugc')
  })

  it('without rules nor website, shows neither', () => {
    renderWithIntl(<CommunityAbout page={GROUP} idPrefix="x" />)
    expect(screen.queryByRole('region', { name: 'Rules' })).toBeNull()
    expect(screen.queryByRole('link')).toBeNull()
  })

  it('leaves out when it was created for a group of the system', () => {
    renderWithIntl(<CommunityAbout page={{ ...GROUP, createdAt: null }} idPrefix="x" />)
    expect(screen.queryByText(/Created/)).toBeNull()
  })

  it('lets a moderator turn its rules into a widget, from the rules (PO, 2026-12-22)', async () => {
    const open = vi.fn()
    renderWithIntl(
      <EditWidgetsContext value={open}>
        <CommunityAbout page={{ ...GROUP, rules: RULES_TEXT }} idPrefix="x" />
      </EditWidgetsContext>,
    )
    const rules = screen.getByRole('region', { name: 'Rules' })
    const turn = within(rules).getByRole('button', { name: 'Turn into a widget' })
    await userEvent.click(turn)
    expect(open).toHaveBeenCalledWith(turn, RULES_TEXT)
  })

  it('offers nothing to turn where the window is not: a visitor, or a post', () => {
    renderWithIntl(<CommunityAbout page={{ ...GROUP, rules: RULES_TEXT }} idPrefix="x" />)
    expect(screen.queryByRole('button', { name: 'Turn into a widget' })).toBeNull()
  })

  it('from the desktop right column, asks the page for the window, for a moderator only (CW-05)', async () => {
    const heard = vi.fn()
    window.addEventListener(EDIT_WIDGETS_EVENT, heard)
    const { unmount } = renderWithIntl(
      <CommunityAbout page={{ ...GROUP, rules: RULES_TEXT }} idPrefix="x" editable />,
    )
    const turn = screen.getByRole('button', { name: 'Turn into a widget' })
    await userEvent.click(turn)
    expect(heard).toHaveBeenCalledTimes(1)
    expect(heard.mock.calls[0]![0].detail).toEqual({ from: turn, rules: RULES_TEXT })
    window.removeEventListener(EDIT_WIDGETS_EVENT, heard)
    unmount()

    renderWithIntl(
      <CommunityAbout
        page={{ ...GROUP, rules: RULES_TEXT, viewerMembership: 'MEMBER' }}
        idPrefix="x"
        editable
      />,
    )
    expect(screen.queryByRole('button', { name: 'Turn into a widget' })).toBeNull()
  })
})
