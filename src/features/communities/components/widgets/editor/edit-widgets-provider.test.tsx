import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { renderWithIntl } from '@/test/render-with-intl'
import { BUTTONS, TEXT } from '../widgets.fixture'
import { requestEditWidgets, useOpenEditWidgets } from '../../moderation-context'
import { ABOUT } from './widgets-preview.fixture'
import { EditWidgetsProvider } from './edit-widgets-provider'

vi.mock('@/lib/communities/join-community.action', () => ({ joinCommunity: vi.fn() }))
vi.mock('@/lib/communities/leave-community.action', () => ({ leaveCommunity: vi.fn() }))
vi.mock('@/lib/communities/set-favorite.action', () => ({ setFavorite: vi.fn() }))
vi.mock('@/i18n/navigation', () => import('@/test/navigation-mock'))
const actions = vi.hoisted(() => ({ saveWidgets: vi.fn() }))
vi.mock('../../../actions/save-widgets.action', () => ({ saveWidgets: actions.saveWidgets }))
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
        about={ABOUT}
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

  it('after a conflict, Reload starts again from the new list, still open (specs/backend-answer-1223 BA-12)', async () => {
    actions.saveWidgets.mockResolvedValue({
      ok: false,
      error: 'communities.widgets.errors.conflict',
    })
    const provider = (widgets: (typeof TEXT | typeof BUTTONS)[], updatedAt: string) => (
      <EditWidgetsProvider
        slug="trading-on-chain"
        about={ABOUT}
        communityId="00000000-0000-4000-8000-000000001009"
        widgets={widgets}
        updatedAt={updatedAt}
      >
        <Opener />
      </EditWidgetsProvider>
    )
    const { rerender } = renderWithIntl(provider([TEXT], '2026-12-23T10:00:00.000Z'))
    await userEvent.click(screen.getByRole('button', { name: 'Open' }))
    const dialog = await screen.findByRole('dialog', { name: 'Edit widgets' }, { timeout: 8000 })
    await userEvent.click(within(dialog).getByRole('button', { name: 'Save' }))
    const alert = await within(dialog).findByRole('alert')
    await userEvent.click(within(alert).getByRole('button', { name: 'Reload' }))

    // The page brings the list another moderator saved.
    rerender(provider([TEXT, BUTTONS], '2026-12-23T11:00:00.000Z'))
    const fresh = await screen.findByRole('dialog', { name: 'Edit widgets' })
    expect(fresh).toHaveTextContent('Links')
    expect(within(fresh).queryByRole('alert')).toBeNull()
  })

  it('is null outside a group page', () => {
    renderWithIntl(<Opener />)
    expect(screen.getByRole('button', { name: 'Open' })).toBeInTheDocument()
  })

  it('opens with the rules when the desktop right column asks for it (CW-05)', async () => {
    renderWithIntl(
      <EditWidgetsProvider
        slug="trading-on-chain"
        about={ABOUT}
        communityId="00000000-0000-4000-8000-000000001009"
        widgets={[TEXT]}
        updatedAt={null}
      >
        <Opener />
      </EditWidgetsProvider>,
    )
    requestEditWidgets(document.getElementById('more'), '1. Be kind.')
    const dialog = await screen.findByRole('dialog', {}, { timeout: 8000 })
    expect(await within(dialog).findByDisplayValue('Be kind.')).toBeInTheDocument()
  })
})
