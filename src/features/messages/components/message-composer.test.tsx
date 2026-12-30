import { fireEvent, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { renderWithIntl } from '@/test/render-with-intl'
import { MessageComposer } from './message-composer'

describe('MessageComposer (DM-18)', () => {
  it('sends with Enter, breaks the line with Shift+Enter and empties the field', async () => {
    const onSend = vi.fn()
    renderWithIntl(<MessageComposer name="@maria" onSend={onSend} />)
    const field = screen.getByRole('textbox', { name: 'Write a message to @maria' })

    await userEvent.type(field, 'Hello{Shift>}{Enter}{/Shift}there')
    expect(onSend).not.toHaveBeenCalled()
    await userEvent.type(field, '{Enter}')

    expect(onSend).toHaveBeenCalledWith('Hello\nthere')
    expect(field).toHaveValue('')
  })

  it('does not send an empty message', async () => {
    const onSend = vi.fn()
    renderWithIntl(<MessageComposer name="@maria" onSend={onSend} />)
    expect(screen.getByRole('button', { name: 'Send' })).toBeDisabled()
    await userEvent.type(screen.getByRole('textbox'), '   {Enter}')
    expect(onSend).not.toHaveBeenCalled()
  })

  it('counts down near the limit and refuses past it', () => {
    // fireEvent, not userEvent: typing 2000 characters one by one takes seconds.
    renderWithIntl(<MessageComposer name="@maria" onSend={vi.fn()} />)
    const field = screen.getByRole('textbox')

    fireEvent.change(field, { target: { value: 'a'.repeat(1900) } })
    expect(screen.getByText('100 characters left')).toBeInTheDocument()

    fireEvent.change(field, { target: { value: 'a'.repeat(2003) } })
    expect(screen.getByText('3 characters over the limit')).toBeInTheDocument()
    expect(field).toHaveAttribute('aria-invalid', 'true')
    expect(screen.getByRole('button', { name: 'Send' })).toBeDisabled()
  })
})
