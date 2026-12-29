import { act, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { closeMessages, getMessagesState, setMessagesUnread } from '@/lib/messages/messages-store'
import { renderWithIntl } from '@/test/render-with-intl'
import { MessagesLauncher } from './messages-launcher'

vi.mock('@/i18n/navigation', () => import('@/test/navigation-mock'))
vi.mock('next/dynamic', () => ({ default: () => () => <div>messages window</div> }))

beforeEach(() => {
  vi.stubGlobal(
    'fetch',
    vi.fn(() => new Promise(() => {})),
  )
})
afterEach(() => {
  closeMessages()
  vi.unstubAllGlobals()
})

describe('MessagesLauncher (DM-01 to DM-03)', () => {
  it('shows how many conversations wait', () => {
    renderWithIntl(<MessagesLauncher />)
    act(() => setMessagesUnread({ count: 12, messages: 30, requests: 1 }))
    expect(screen.getByRole('button', { name: /Messages/ })).toHaveTextContent('9+')
  })

  it('opens and closes the window; only the host mounts it', async () => {
    renderWithIntl(
      <>
        <MessagesLauncher hostsWindow />
        <MessagesLauncher />
      </>,
    )
    const [host] = screen.getAllByRole('button', { name: /Messages/ })
    expect(host).toHaveAttribute('aria-expanded', 'false')

    await userEvent.click(host!)
    expect(getMessagesState().open).toBe(true)
    expect(host).toHaveAttribute('aria-expanded', 'true')
    expect(screen.getAllByText('messages window')).toHaveLength(1)

    await userEvent.click(host!)
    expect(getMessagesState().open).toBe(false)
  })
})
