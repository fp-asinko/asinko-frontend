import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { renderWithIntl } from '@/test/render-with-intl'
import { useOpenEditGroupOptional } from '../moderation-context'
import { EditGroupPrompt, EditGroupProvider } from './edit-group-button'

vi.mock('@/lib/communities/join-community.action', () => ({ joinCommunity: vi.fn() }))
vi.mock('@/lib/communities/leave-community.action', () => ({ leaveCommunity: vi.fn() }))
vi.mock('@/lib/communities/set-favorite.action', () => ({ setFavorite: vi.fn() }))
vi.mock('@/i18n/navigation', () => import('@/test/navigation-mock'))
// The real window, without its actions (they need the env).
vi.mock('../../actions/update-group.action', () => ({ updateGroup: vi.fn() }))
vi.mock('../../actions/upload-group-image.action', () => ({ uploadGroupImage: vi.fn() }))

const GROUP = {
  id: '00000000-0000-4000-8000-000000001001',
  slug: 'options-flow',
  handle: '#options-flow',
  name: 'Options Flow',
  description: null,
  rules: null,
  mainUrl: null,
  avatarUrl: null,
  bannerUrl: null,
}

/** What the header's "⋯" does: opens it and hands the focus back to another element. */
function Opener() {
  const open = useOpenEditGroupOptional()
  return (
    <>
      <button type="button" id="more">
        More
      </button>
      <button type="button" onClick={() => open?.(undefined, document.getElementById('more'))}>
        Open
      </button>
    </>
  )
}

describe('EditGroupProvider (specs/community-edit CE-01, CE-07; specs/header-actions HA-05)', () => {
  it('loads nothing until opened, then opens the window and gives the focus to `from`', async () => {
    renderWithIntl(
      <EditGroupProvider group={GROUP}>
        <Opener />
      </EditGroupProvider>,
    )
    expect(screen.queryByRole('dialog')).toBeNull()
    await userEvent.click(screen.getByRole('button', { name: 'Open' }))
    expect(await screen.findByRole('dialog', { name: 'Edit group' })).toBeInTheDocument()
    await waitFor(() => expect(screen.getByRole('textbox', { name: 'Name' })).toHaveFocus())
    await userEvent.keyboard('{Escape}')
    await waitFor(() => expect(screen.getByRole('button', { name: 'More' })).toHaveFocus())
  })

  it('is null outside a group page', () => {
    renderWithIntl(<Opener />)
    expect(screen.getByRole('button', { name: 'Open' })).toBeInTheDocument()
  })

  it('opens it on the field a step asks for', async () => {
    renderWithIntl(
      <EditGroupProvider group={GROUP}>
        <EditGroupPrompt field="rules">Write its rules</EditGroupPrompt>
      </EditGroupProvider>,
    )
    await userEvent.click(screen.getByRole('button', { name: 'Write its rules' }))
    await waitFor(() => expect(screen.getByRole('textbox', { name: 'Rules' })).toHaveFocus())
  })
})
