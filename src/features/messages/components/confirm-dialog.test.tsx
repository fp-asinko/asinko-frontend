import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { renderWithIntl } from '@/test/render-with-intl'
import { ConfirmDialog } from './confirm-dialog'

function renderConfirm(pending = false) {
  const handlers = { onConfirm: vi.fn(), onClose: vi.fn() }
  renderWithIntl(
    <ConfirmDialog
      open
      title="Block @maria?"
      body="@maria won't be able to message you."
      confirm="Block"
      cancel="Cancel"
      pending={pending}
      {...handlers}
    />,
  )
  return handlers
}

describe('ConfirmDialog (DM-24, DM-28)', () => {
  it('asks, with its title and what happens', () => {
    renderConfirm()
    const dialog = screen.getByRole('alertdialog', { name: 'Block @maria?' })
    expect(dialog).toHaveAccessibleDescription("@maria won't be able to message you.")
  })

  it('confirms, or closes without doing it', async () => {
    const { onConfirm, onClose } = renderConfirm()
    await userEvent.click(screen.getByRole('button', { name: 'Block' }))
    expect(onConfirm).toHaveBeenCalledOnce()
    await userEvent.click(screen.getByRole('button', { name: 'Cancel' }))
    expect(onClose).toHaveBeenCalled()
  })

  it('does not confirm twice while it works', async () => {
    const { onConfirm } = renderConfirm(true)
    const confirm = screen.getByRole('button', { name: 'Block' })
    expect(confirm).toHaveAttribute('aria-disabled', 'true')
    await userEvent.click(confirm)
    expect(onConfirm).not.toHaveBeenCalled()
  })
})
