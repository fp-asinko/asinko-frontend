import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { renderWithIntl } from '@/test/render-with-intl'
import { RedoDialog } from './redo-dialog'

describe('RedoDialog (specs/investor-quiz QZ-12)', () => {
  it('asks, confirms without closing itself and says a failure inside', async () => {
    const onConfirm = vi.fn()
    const onOpenChange = vi.fn()
    const { rerender } = renderWithIntl(
      <RedoDialog
        open
        onOpenChange={onOpenChange}
        onConfirm={onConfirm}
        redoing={false}
        failed={false}
      />,
    )
    expect(screen.getByRole('alertdialog', { name: 'Redo the quiz?' })).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Redo' }))
    expect(onConfirm).toHaveBeenCalledOnce()
    expect(onOpenChange).not.toHaveBeenCalled()
    rerender(
      <RedoDialog open onOpenChange={onOpenChange} onConfirm={onConfirm} redoing={false} failed />,
    )
    expect(screen.getByRole('alert')).toHaveTextContent('We couldn’t start the quiz again.')
    await userEvent.click(screen.getByRole('button', { name: 'Cancel' }))
    expect(onOpenChange).toHaveBeenCalledWith(false, expect.anything())
  })
})
