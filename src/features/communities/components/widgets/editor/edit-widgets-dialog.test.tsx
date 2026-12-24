import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { router } from '@/test/navigation-mock'
import { renderWithIntl } from '@/test/render-with-intl'
import { BUTTONS, TEXT } from '../widgets.fixture'
import { EditWidgetsDialog } from './edit-widgets-dialog'
import { ABOUT } from './widgets-preview.fixture'

vi.mock('@/i18n/navigation', () => import('@/test/navigation-mock'))
const actions = vi.hoisted(() => ({ saveWidgets: vi.fn() }))
vi.mock('../../../actions/save-widgets.action', () => ({ saveWidgets: actions.saveWidgets }))
vi.mock('../../../actions/find-widget-communities.action', () => ({
  findWidgetCommunities: vi.fn(),
}))
vi.mock('../../../actions/upload-widget-image.action', () => ({ uploadWidgetImage: vi.fn() }))

function renderDialog(rulesText?: string, updatedAt: string | null = null) {
  const onOpenChange = vi.fn()
  const onSaved = vi.fn()
  const onReload = vi.fn()
  renderWithIntl(
    <EditWidgetsDialog
      layout="modal"
      open
      onOpenChange={onOpenChange}
      slug="trading-on-chain"
      handle="#TradingOnChain"
      communityId="00000000-0000-4000-8000-000000001009"
      widgets={[TEXT, BUTTONS]}
      updatedAt={updatedAt}
      onReload={onReload}
      onSaved={onSaved}
      rulesText={rulesText}
    />,
  )
  return { onOpenChange, onSaved, onReload }
}

const dialog = () => screen.getByRole('dialog')
const button = (name: string | RegExp) => within(dialog()).getByRole('button', { name })
const rows = () => within(dialog()).getAllByRole('listitem').slice(1)

describe('EditWidgetsDialog (specs/community-widgets CW-08 to CW-12)', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    actions.saveWidgets.mockResolvedValue({ ok: true, data: [] })
  })

  it('adds a text widget at the end and saves the whole list', async () => {
    const { onOpenChange, onSaved } = renderDialog()
    expect(within(dialog()).getByText('Widgets: 2/20')).toBeInTheDocument()
    await userEvent.click(button('Add widget'))
    await userEvent.click(await screen.findByRole('menuitem', { name: /^Text/ }))

    await userEvent.type(within(dialog()).getByRole('textbox', { name: 'Title' }), 'Hello')
    await userEvent.type(within(dialog()).getByRole('textbox', { name: 'Text' }), 'Be kind.')
    await userEvent.click(button('Done'))
    expect(rows()).toHaveLength(3)
    expect(rows()[2]).toHaveTextContent('Hello')

    await userEvent.click(button('Save'))
    expect(actions.saveWidgets).toHaveBeenCalledWith({
      slug: 'trading-on-chain',
      items: [
        expect.objectContaining({ id: 'w-text', type: 'TEXT' }),
        expect.objectContaining({ id: 'w-buttons', type: 'BUTTONS' }),
        { type: 'TEXT', title: 'Hello', body: 'Be kind.' },
      ],
    })
    expect(onSaved).toHaveBeenCalled()
    expect(onOpenChange).toHaveBeenCalledWith(false)
    expect(router.refresh).toHaveBeenCalled()
  })

  it('says what a form misses, and Back from a new widget drops it', async () => {
    renderDialog()
    await userEvent.click(button('Add widget'))
    await userEvent.click(await screen.findByRole('menuitem', { name: /^Text/ }))
    await userEvent.click(button('Done'))
    expect(within(dialog()).getByText('Write a title')).toBeInTheDocument()
    await userEvent.click(button('Back'))
    expect(rows()).toHaveLength(2)
  })

  it('edits one in its form, and deletes it after asking', async () => {
    renderDialog()
    await userEvent.click(button('Edit Welcome'))
    const title = within(dialog()).getByRole('textbox', { name: 'Title' })
    await userEvent.clear(title)
    await userEvent.type(title, 'Hi there')
    await userEvent.click(button('Done'))
    expect(rows()[0]).toHaveTextContent('Hi there')

    await userEvent.click(button('Edit Hi there'))
    await userEvent.click(button('Delete widget'))
    const ask = await screen.findByRole('alertdialog', { name: 'Delete this widget?' })
    await userEvent.click(within(ask).getByRole('button', { name: 'Delete' }))
    expect(rows()).toHaveLength(1)
  })

  it('asks before closing with changes, and closes at once without them', async () => {
    const { onOpenChange } = renderDialog()
    await userEvent.click(button('Cancel'))
    expect(onOpenChange).toHaveBeenCalledWith(false)

    onOpenChange.mockClear()
    await userEvent.click(button('Move Welcome down'))
    await userEvent.click(button('Cancel'))
    expect(await screen.findByRole('alertdialog', { name: 'Discard changes?' })).toBeInTheDocument()
    expect(onOpenChange).not.toHaveBeenCalled()
  })

  it('marks the widget the server refused, keeping the list', async () => {
    actions.saveWidgets.mockResolvedValue({
      ok: false,
      error: 'communities.widgets.errors.invalid',
      fieldErrors: { '1': ['communities.widgets.errors.invalidButtons'] },
    })
    const { onOpenChange } = renderDialog()
    await userEvent.click(button('Save'))
    expect(await within(dialog()).findByRole('alert')).toHaveTextContent(
      'A widget has something to fix: it is marked.',
    )
    expect(rows()[1]).toHaveTextContent('Check its buttons')
    expect(onOpenChange).not.toHaveBeenCalled()
  })

  it('sends when it started from, and offers Reload when another moderator saved first (BA-11, BA-12)', async () => {
    const at = '2026-12-23T14:49:25.978Z'
    actions.saveWidgets.mockResolvedValue({
      ok: false,
      error: 'communities.widgets.errors.conflict',
    })
    const { onOpenChange, onReload } = renderDialog(undefined, at)
    await userEvent.click(within(rows()[0]!).getByRole('button', { name: /^Move .* down$/ }))
    await userEvent.click(button('Save'))
    expect(actions.saveWidgets).toHaveBeenCalledWith(expect.objectContaining({ ifUpdatedAt: at }))

    const alert = await within(dialog()).findByRole('alert')
    expect(alert).toHaveTextContent('Another moderator changed the widgets.')
    // What was edited stays until Reload.
    expect(rows()[0]).toHaveTextContent('Links')
    expect(onOpenChange).not.toHaveBeenCalled()
    await userEvent.click(within(alert).getByRole('button', { name: 'Reload' }))
    expect(onReload).toHaveBeenCalled()
    expect(router.refresh).toHaveBeenCalled()
  })

  it('starts with the group rules as a new Rules widget, open in its form (PO, 2026-12-22)', async () => {
    renderDialog('1. Be kind.\n2. No spam.')
    expect(within(dialog()).getByRole('textbox', { name: 'Title' })).toHaveValue('Rules')
    expect(
      within(dialog())
        .getAllByRole('textbox', { name: 'Rule' })
        .map((box) => (box as HTMLInputElement).value),
    ).toEqual(['Be kind.', 'No spam.'])
    // Back drops it, as any new widget never finished.
    await userEvent.click(button('Back'))
    expect(rows()).toHaveLength(2)
  })

  describe('as "Edit group" (specs/edit-widgets-style)', () => {
    function renderWithPreview() {
      renderWithIntl(
        <EditWidgetsDialog
          layout="modal"
          open
          onOpenChange={vi.fn()}
          slug="trading-on-chain"
          handle="#TradingOnChain"
          about={ABOUT}
          communityId="00000000-0000-4000-8000-000000001009"
          widgets={[TEXT, BUTTONS]}
          onSaved={vi.fn()}
        />,
      )
      return screen.getByRole('complementary', { name: 'How your column looks' })
    }

    it('names the list and the form under their titles, with Done at the bottom (EW-04, EW-05)', async () => {
      renderDialog()
      expect(within(dialog()).getByText("#TradingOnChain's right column")).toBeInTheDocument()
      await userEvent.click(button('Edit Welcome'))
      expect(within(dialog()).getByRole('heading', { name: 'Text' })).toBeInTheDocument()
      expect(
        within(dialog()).getByText('Announcements, guidelines or anything for visitors.'),
      ).toBeInTheDocument()
      expect(button('Done')).toHaveAttribute('type', 'submit')
      expect(button('Delete widget')).toBeInTheDocument()
    })

    it('shows the column as it will look, following what is written (EW-07, EW-08)', async () => {
      const preview = renderWithPreview()
      expect(preview).toHaveTextContent('Welcome')
      await userEvent.click(button('Edit Welcome'))
      const title = within(dialog()).getByRole('textbox', { name: 'Title' })
      await userEvent.clear(title)
      await userEvent.type(title, 'Hello all')
      expect(preview).toHaveTextContent('Hello all')
      expect(preview.querySelector('[data-editing]')).toHaveTextContent('Hello all')
    })

    it('goes back to what was there when leaving a form without Done (EW-08)', async () => {
      const preview = renderWithPreview()
      await userEvent.click(button('Edit Welcome'))
      await userEvent.type(within(dialog()).getByRole('textbox', { name: 'Title' }), '!!')
      expect(preview).toHaveTextContent('Welcome!!')
      await userEvent.click(button('Back'))
      expect(preview).not.toHaveTextContent('Welcome!!')
      expect(preview).toHaveTextContent('Welcome')
    })
  })

  describe('light, with the types when empty (specs/edit-windows-light)', () => {
    function renderWith(widgets: Parameters<typeof EditWidgetsDialog>[0]['widgets']) {
      const onOpenChange = vi.fn()
      renderWithIntl(
        <EditWidgetsDialog
          layout="modal"
          open
          onOpenChange={onOpenChange}
          slug="trading-on-chain"
          handle="#TradingOnChain"
          about={ABOUT}
          communityId="00000000-0000-4000-8000-000000001009"
          widgets={widgets}
          onSaved={vi.fn()}
        />,
      )
      return { onOpenChange }
    }

    it('shows the column on a white panel with its line, without the logo (EL-01 to EL-03)', () => {
      renderWith([TEXT])
      const panel = screen.getByRole('complementary', { name: 'How your column looks' })
      // White, as the page: the column's gray cards need no box around them (EL-03).
      expect(panel).toHaveClass('bg-background', 'border-l')
      expect(panel).not.toHaveClass('bg-surface')
      expect(panel).not.toHaveTextContent('Asinko')
    })

    it('without widgets, offers the six types as cards; one opens its form (EL-09, EL-11)', async () => {
      renderWith([])
      expect(within(dialog()).queryByRole('button', { name: 'Add widget' })).toBeNull()
      for (const name of ['Text', 'Rules', 'Buttons', 'Communities', 'Images', 'Calendar'])
        expect(button(new RegExp(`^${name}`))).toBeInTheDocument()
      expect(button(/^Buttons/)).toHaveTextContent('Up to 10 buttons to websites or communities.')
      await userEvent.click(button(/^Text/))
      expect(within(dialog()).getByRole('heading', { name: 'Text' })).toBeInTheDocument()
      expect(within(dialog()).getByRole('textbox', { name: 'Title' })).toHaveFocus()
    })

    it('with a widget, no cards: "Add widget" as always (EL-10)', () => {
      renderWith([TEXT])
      expect(button('Add widget')).toBeInTheDocument()
      expect(within(dialog()).queryByRole('button', { name: /^Calendar/ })).toBeNull()
    })

    it('asks before closing with changes (EL-12)', async () => {
      const { onOpenChange } = renderWith([TEXT, BUTTONS])
      await userEvent.click(button('Move Welcome down'))
      await userEvent.click(button('Cancel'))
      expect(onOpenChange).not.toHaveBeenCalled()
      expect(await screen.findByRole('alertdialog')).toBeInTheDocument()
    })

    it('under lg, "Preview" shows the column instead of the list, and "Edit" brings it back (EL-13)', async () => {
      renderWith([TEXT])
      const toggle = button('Preview')
      await userEvent.click(toggle)
      const previews = within(dialog()).getAllByText('Welcome')
      expect(previews.length).toBeGreaterThan(1)
      expect(button('Edit Welcome').closest('.max-lg\\:hidden')).not.toBeNull()
      expect(toggle).toHaveTextContent('Edit')
      expect(toggle).toHaveFocus()
      await userEvent.click(toggle)
      expect(button('Edit Welcome').closest('.max-lg\\:hidden')).toBeNull()
    })
  })
})
