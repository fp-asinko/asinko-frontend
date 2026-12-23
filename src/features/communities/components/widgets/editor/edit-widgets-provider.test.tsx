import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { renderWithIntl } from '@/test/render-with-intl'
import { TEXT } from '../widgets.fixture'
import { useOpenEditWidgets } from '../../moderation-context'
import { EditWidgetsProvider } from './edit-widgets-provider'

vi.mock('@/lib/communities/join-community.action', () => ({ joinCommunity: vi.fn() }))
vi.mock('@/lib/communities/leave-community.action', () => ({ leaveCommunity: vi.fn() }))
vi.mock('@/lib/communities/set-favorite.action', () => ({ setFavorite: vi.fn() }))
vi.mock('@/i18n/navigation', () => import('@/test/navigation-mock'))
vi.mock('../../../actions/save-widgets.action', () => ({ saveWidgets: vi.fn() }))
vi.mock('../../../actions/find-widget-communities.action', () => ({
  findWidgetCommunities: vi.fn(),
}))
vi.mock('../../../actions/upload-widget-image.action', () => ({ uploadWidgetImage: vi.fn() }))

function Opener() {
  const open = useOpenEditWidgets()
  return (
    <>
      <button type="button" id="more">
        More
      </button>
      <button type="button" onClick={() => open?.(document.getElementById('more'))}>
        Open
      </button>
    </>
  )
}

describe('EditWidgetsProvider (specs/community-widgets CW-08; specs/header-actions HA-05)', () => {
  it('opens "Edit widgets" with the group widgets, and closing gives the focus to `from`', async () => {
    renderWithIntl(
      <EditWidgetsProvider
        slug="trading-on-chain"
        communityId="00000000-0000-4000-8000-000000001009"
        widgets={[TEXT]}
        updatedAt={null}
      >
        <Opener />
      </EditWidgetsProvider>,
    )
    expect(screen.queryByRole('dialog')).toBeNull()
    await userEvent.click(screen.getByRole('button', { name: 'Open' }))
    const dialog = await screen.findByRole('dialog', { name: 'Edit widgets' }, { timeout: 8000 })
    expect(dialog).toHaveTextContent('Welcome')
    await userEvent.keyboard('{Escape}')
    await vi.waitFor(() => expect(screen.getByRole('button', { name: 'More' })).toHaveFocus())
  })

  it('is null outside a group page', () => {
    renderWithIntl(<Opener />)
    expect(screen.getByRole('button', { name: 'Open' })).toBeInTheDocument()
  })
})
