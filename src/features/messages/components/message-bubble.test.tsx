import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { renderWithIntl } from '@/test/render-with-intl'
import { MessageBubble } from './message-bubble'

const at = '2026-12-29T10:00:00.000Z'

describe('MessageBubble (DM-13, DM-16, DM-19)', () => {
  it('says whose it is for a screen reader', () => {
    renderWithIntl(
      <MessageBubble
        item={{ id: 'm1', body: 'Hi', mine: false, at, status: 'sent' }}
        senderName="@maria"
        onRetry={vi.fn()}
      />,
    )
    expect(screen.getByText(/@maria, 10:00 AM:/)).toBeInTheDocument()
    expect(screen.getByText('Hi')).toBeInTheDocument()
  })

  it('links only http(s) links, safely, and shows the host of a long one', () => {
    const long = `https://www.example.com/${'a'.repeat(60)}`
    renderWithIntl(
      <MessageBubble
        item={{
          id: 'm1',
          body: `see ${long} and javascript:alert(1)`,
          mine: true,
          at,
          status: 'sent',
        }}
        senderName="@maria"
        onRetry={vi.fn()}
      />,
    )
    const link = screen.getByRole('link', { name: 'example.com' })
    expect(link).toHaveAttribute('href', long)
    expect(link).toHaveAttribute('rel', 'noopener noreferrer nofollow ugc')
    expect(screen.getAllByRole('link')).toHaveLength(1)
  })

  it('marks one on its way and lets a failed one be retried', async () => {
    const onRetry = vi.fn()
    const { rerender } = renderWithIntl(
      <MessageBubble
        item={{ id: 'local-1', body: 'Hi', mine: true, at, status: 'sending' }}
        senderName="@maria"
        onRetry={onRetry}
      />,
    )
    expect(screen.getByText('Sending…')).toBeInTheDocument()
    rerender(
      <MessageBubble
        item={{ id: 'local-1', body: 'Hi', mine: true, at, status: 'failed' }}
        senderName="@maria"
        onRetry={onRetry}
      />,
    )
    await userEvent.click(screen.getByRole('button', { name: 'Retry' }))
    expect(onRetry).toHaveBeenCalledWith('local-1')
  })
})
