import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { ReactNode } from 'react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { AuthGateProvider } from '@/components/organisms/auth-gate'
import { JoinedProvider } from '@/components/organisms/join'
import { renderWithIntl } from '@/test/render-with-intl'
import type { CommunityPage } from '../communities.types'
import { HeaderMoreMenu } from './community-actions'
import { EditGroupContext, EditWidgetsContext } from './moderation-context'

vi.mock('@/lib/communities/join-community.action', () => ({ joinCommunity: vi.fn() }))
vi.mock('@/lib/communities/leave-community.action', () => ({ leaveCommunity: vi.fn() }))
vi.mock('@/i18n/navigation', () => import('@/test/navigation-mock'))
const setFavorite = vi.hoisted(() => vi.fn())
vi.mock('@/lib/communities/set-favorite.action', () => ({ setFavorite }))

function renderMenu(
  membership: CommunityPage['viewerMembership'],
  {
    favorite = false,
    editGroup,
    editWidgets,
  }: {
    favorite?: boolean
    editGroup?: (field?: unknown, from?: HTMLElement | null) => void
    editWidgets?: (from: HTMLElement | null) => void
  } = {},
) {
  let tree: ReactNode = (
    <HeaderMoreMenu slug="macro" handle="#macro" membership={membership} favorite={favorite} />
  )
  if (editGroup) tree = <EditGroupContext value={editGroup}>{tree}</EditGroupContext>
  if (editWidgets) tree = <EditWidgetsContext value={editWidgets}>{tree}</EditWidgetsContext>
  renderWithIntl(
    <AuthGateProvider signedIn>
      <JoinedProvider>{tree}</JoinedProvider>
    </AuthGateProvider>,
  )
}

const more = () => screen.getByRole('button', { name: 'More actions for #macro' })

describe('HeaderMoreMenu (specs/header-actions HA-02, HA-03, HA-05, HA-06)', () => {
  beforeEach(() => vi.clearAllMocks())

  it('does not show for someone who is not a member nor a moderator', () => {
    renderMenu(null)
    expect(screen.queryByRole('button', { name: /More actions/ })).toBeNull()
  })

  it('offers a member the favorite mark, and marks it', async () => {
    setFavorite.mockResolvedValue({ ok: true, data: { favorite: true } })
    renderMenu('MEMBER')
    expect(more()).toHaveAttribute('aria-haspopup', 'menu')
    await userEvent.click(more())
    const items = await screen.findAllByRole('menuitem', {}, { timeout: 8000 })
    expect(items.map((item) => item.textContent)).toEqual(['Add to favorites'])
    await userEvent.click(items[0]!)
    expect(setFavorite).toHaveBeenCalledWith({ slug: 'macro', favorite: true })
    await waitFor(() => expect(more()).toHaveFocus())
    await userEvent.click(more())
    expect(
      await screen.findByRole('menuitem', { name: 'Remove from favorites' }),
    ).toBeInTheDocument()
  })

  it("adds a moderator's tools, which open their windows with the focus back on the ⋯", async () => {
    const editGroup = vi.fn()
    const editWidgets = vi.fn()
    renderMenu('MODERATOR', { editGroup, editWidgets })
    await userEvent.click(more())
    const items = await screen.findAllByRole('menuitem', {}, { timeout: 8000 })
    expect(items.map((item) => item.textContent)).toEqual([
      'Add to favorites',
      'Edit group',
      'Edit widgets',
    ])
    await userEvent.click(screen.getByRole('menuitem', { name: 'Edit group' }))
    expect(editGroup).toHaveBeenCalledWith(undefined, more())
    await userEvent.click(more())
    await userEvent.click(await screen.findByRole('menuitem', { name: 'Edit widgets' }))
    expect(editWidgets).toHaveBeenCalledWith(more())
  })

  it('works with the keyboard and closes with Escape', async () => {
    renderMenu('MEMBER')
    more().focus()
    await userEvent.keyboard('{Enter}')
    expect(await screen.findByRole('menu', {}, { timeout: 8000 })).toBeInTheDocument()
    await userEvent.keyboard('{Escape}')
    await waitFor(() => expect(screen.queryByRole('menu')).toBeNull())
    expect(more()).toHaveFocus()
  })

  it('says so when the favorite could not be saved', async () => {
    setFavorite.mockResolvedValue({ ok: false, error: 'api.errors.UNAVAILABLE' })
    renderMenu('MEMBER')
    await userEvent.click(more())
    await userEvent.click(
      await screen.findByRole('menuitem', { name: 'Add to favorites' }, { timeout: 8000 }),
    )
    expect(await screen.findByRole('alert')).toHaveTextContent('Could not save. Try again.')
  })
})
