import { act, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  closeMessages,
  getMessagesState,
  openMessages,
  setMessagesUnread,
  startMessagesPolling,
} from '@/lib/messages/messages-store'
import { renderWithIntl } from '@/test/render-with-intl'
import { conversation, CONVERSATION_ID, FEDERICO_ID } from '../messages.fixtures'
import { MessagesWindow } from './messages-window'

vi.mock('@/i18n/navigation', () => import('@/test/navigation-mock'))
const actions = vi.hoisted(() => ({
  loadInbox: vi.fn(),
  loadRequests: vi.fn(),
  findConversationWith: vi.fn(),
  notify: vi.fn(),
}))
vi.mock('../actions/inbox.action', () => ({
  loadInbox: actions.loadInbox,
  loadRequests: actions.loadRequests,
}))
vi.mock('../actions/open-conversation-with.action', () => ({
  findConversationWith: actions.findConversationWith,
}))
vi.mock('@/components/organisms/toaster/notify', () => ({ notify: actions.notify }))
// The conversation has its own tests: here, only which one opens.
vi.mock('./conversation-view', () => ({
  ConversationView: ({
    mode,
    back,
    onGone,
    onLeft,
  }: {
    mode: { kind: string; id?: string; target?: { userId: string } }
    back: React.ReactNode
    onGone: () => void
    onLeft: (message: string) => void
  }) => (
    <div>
      <p>{`conversation ${mode.kind} ${mode.id ?? mode.target?.userId}`}</p>
      {back}
      <button type="button" onClick={onGone}>
        gone
      </button>
      <button type="button" onClick={() => onLeft('Request declined')}>
        left
      </button>
    </div>
  ),
}))

// "New message" has its own tests too: here, where it goes and what choosing someone opens.
vi.mock('./compose-view', () => ({
  ComposeView: ({
    back,
    onPick,
  }: {
    back: React.ReactNode
    onPick: (person: { userId: string; username: string }) => void
  }) => (
    <div>
      <p>compose</p>
      {back}
      <button
        type="button"
        onClick={() =>
          onPick({
            userId: FEDERICO_ID,
            username: 'federico',
            displayName: null,
            avatarUrl: null,
          } as never)
        }
      >
        pick federico
      </button>
    </div>
  ),
}))

const target = { userId: FEDERICO_ID, username: 'federico', displayName: null, avatarUrl: null }
let stop: () => void

beforeEach(() => {
  vi.resetAllMocks()
  vi.stubGlobal(
    'fetch',
    vi.fn(() => new Promise(() => {})),
  )
  actions.loadInbox.mockResolvedValue({
    ok: true,
    data: { items: [conversation()], nextCursor: null },
  })
  actions.loadRequests.mockResolvedValue({ ok: true, data: { items: [], nextCursor: null } })
  stop = startMessagesPolling()
})
afterEach(() => {
  closeMessages()
  stop()
  vi.unstubAllGlobals()
})

describe('MessagesWindow (DM-04 to DM-07, DM-27)', () => {
  it('opens on the inbox and goes into a conversation and back', async () => {
    act(() => openMessages())
    renderWithIntl(<MessagesWindow />)

    expect(screen.getByRole('dialog', { name: 'Messages' })).toBeInTheDocument()
    await userEvent.click(await screen.findByRole('button', { name: /@federico/ }))
    expect(screen.getByText(`conversation existing ${CONVERSATION_ID}`)).toBeInTheDocument()

    await userEvent.click(screen.getByRole('button', { name: 'Back to messages' }))
    expect(await screen.findByRole('button', { name: /@federico/ })).toBeInTheDocument()
  })

  it('shows the requests and returns to the inbox', async () => {
    act(() => {
      openMessages()
      setMessagesUnread({ count: 1, messages: 0, requests: 1 })
    })
    renderWithIntl(<MessagesWindow />)
    await userEvent.click(await screen.findByRole('button', { name: /Message requests/ }))
    expect(await screen.findByText('No message requests')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Back to messages' }))
    expect(screen.getByRole('heading', { name: 'Messages' })).toBeInTheDocument()
  })

  it('closes with its button', async () => {
    act(() => openMessages())
    renderWithIntl(<MessagesWindow />)
    await userEvent.click(screen.getByRole('button', { name: 'Close messages' }))
    expect(getMessagesState().open).toBe(false)
  })

  it('opens toward someone: their conversation, or a new one', async () => {
    actions.findConversationWith.mockResolvedValueOnce({ ok: true, data: conversation() })
    act(() => openMessages(target))
    const { unmount } = renderWithIntl(<MessagesWindow />)
    expect(await screen.findByText(`conversation existing ${CONVERSATION_ID}`)).toBeInTheDocument()
    expect(actions.findConversationWith).toHaveBeenCalledWith(FEDERICO_ID)
    unmount()

    actions.findConversationWith.mockResolvedValueOnce({ ok: true, data: null })
    act(() => openMessages(target))
    renderWithIntl(<MessagesWindow />)
    expect(await screen.findByText(`conversation new ${FEDERICO_ID}`)).toBeInTheDocument()
  })

  it('goes back with a notice when the conversation is gone or left', async () => {
    act(() => openMessages())
    renderWithIntl(<MessagesWindow />)
    await userEvent.click(await screen.findByRole('button', { name: /@federico/ }))
    await userEvent.click(screen.getByRole('button', { name: 'gone' }))
    await waitFor(() =>
      expect(actions.notify).toHaveBeenCalledWith({
        message: 'This conversation is no longer available.',
        kind: 'info',
      }),
    )

    await userEvent.click(await screen.findByRole('button', { name: /@federico/ }))
    await userEvent.click(screen.getByRole('button', { name: 'left' }))
    expect(actions.notify).toHaveBeenLastCalledWith({
      message: 'Request declined',
      kind: 'success',
    })
  })
})

describe('MessagesWindow with two panes, from lg (DM-04)', () => {
  beforeEach(() => {
    const original = window.matchMedia
    vi.stubGlobal('matchMedia', (query: string) => ({ ...original(query), matches: true }))
  })

  it('keeps the list beside the conversation, with no way back', async () => {
    act(() => openMessages())
    renderWithIntl(<MessagesWindow />)

    expect(await screen.findByText('Choose a conversation')).toBeInTheDocument()
    const row = await screen.findByRole('button', { name: /@federico/ })
    await userEvent.click(row)

    expect(screen.getByText(`conversation existing ${CONVERSATION_ID}`)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /@federico/ })).toHaveAttribute(
      'aria-current',
      'true',
    )
    expect(screen.queryByRole('button', { name: 'Back to messages' })).not.toBeInTheDocument()
    expect(screen.queryByText('Choose a conversation')).not.toBeInTheDocument()
  })

  it('asks the list again after leaving a conversation', async () => {
    act(() => openMessages())
    renderWithIntl(<MessagesWindow />)
    await userEvent.click(await screen.findByRole('button', { name: /@federico/ }))
    const calls = actions.loadInbox.mock.calls.length
    await userEvent.click(screen.getByRole('button', { name: 'left' }))

    expect(await screen.findByText('Choose a conversation')).toBeInTheDocument()
    await waitFor(() => expect(actions.loadInbox.mock.calls.length).toBeGreaterThan(calls))
  })
})

describe('MessagesWindow, new message (specs/message-compose)', () => {
  it('has the pencil only on the inbox, and opens in place of the list (NM-01, NM-02)', async () => {
    act(() => openMessages())
    renderWithIntl(<MessagesWindow />)
    await screen.findByRole('button', { name: /@federico/ })
    await userEvent.click(screen.getByRole('button', { name: 'New message' }))

    expect(screen.getByText('compose')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /@federico/ })).not.toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Back to messages' }))
    expect(await screen.findByRole('button', { name: /@federico/ })).toBeInTheDocument()
  })

  it('has no pencil on the requests', async () => {
    act(() => {
      openMessages()
      setMessagesUnread({ count: 1, messages: 0, requests: 1 })
    })
    renderWithIntl(<MessagesWindow />)
    await userEvent.click(await screen.findByRole('button', { name: /Message requests/ }))
    await screen.findByText('No message requests')
    expect(screen.queryByRole('button', { name: 'New message' })).not.toBeInTheDocument()
  })

  it('opens the existing conversation, and back goes to the inbox (NM-10)', async () => {
    actions.findConversationWith.mockResolvedValue({ ok: true, data: conversation() })
    act(() => openMessages())
    renderWithIntl(<MessagesWindow />)
    await userEvent.click(await screen.findByRole('button', { name: 'New message' }))
    await userEvent.click(screen.getByRole('button', { name: 'pick federico' }))

    expect(await screen.findByText(`conversation existing ${CONVERSATION_ID}`)).toBeInTheDocument()
    expect(actions.findConversationWith).toHaveBeenCalledWith(FEDERICO_ID)
    await userEvent.click(screen.getByRole('button', { name: 'Back to messages' }))
    expect(await screen.findByRole('button', { name: /@federico/ })).toBeInTheDocument()
    expect(screen.queryByText('compose')).not.toBeInTheDocument()
  })

  it('opens a new conversation when there is none (NM-10)', async () => {
    actions.findConversationWith.mockResolvedValue({ ok: true, data: null })
    act(() => openMessages())
    renderWithIntl(<MessagesWindow />)
    await userEvent.click(await screen.findByRole('button', { name: 'New message' }))
    await userEvent.click(screen.getByRole('button', { name: 'pick federico' }))
    expect(await screen.findByText(`conversation new ${FEDERICO_ID}`)).toBeInTheDocument()
  })

  it('opens a new conversation when finding the existing one fails (NM-10)', async () => {
    actions.findConversationWith.mockRejectedValue(new Error('connection dropped'))
    act(() => openMessages())
    renderWithIntl(<MessagesWindow />)
    await userEvent.click(await screen.findByRole('button', { name: 'New message' }))
    await userEvent.click(screen.getByRole('button', { name: 'pick federico' }))
    expect(await screen.findByText(`conversation new ${FEDERICO_ID}`)).toBeInTheDocument()
  })

  it('offers it from an empty inbox (NM-03)', async () => {
    actions.loadInbox.mockResolvedValue({ ok: true, data: { items: [], nextCursor: null } })
    act(() => openMessages())
    renderWithIntl(<MessagesWindow />)
    expect(
      await screen.findByText(
        'Write to someone you follow with “New message” or from their profile.',
      ),
    ).toBeInTheDocument()
    const buttons = screen.getAllByRole('button', { name: 'New message' })
    expect(buttons).toHaveLength(2)
    await userEvent.click(buttons[1]!)
    expect(screen.getByText('compose')).toBeInTheDocument()
  })
})

describe('MessagesWindow, new message with two panes (NM-02)', () => {
  beforeEach(() => {
    const original = window.matchMedia
    vi.stubGlobal('matchMedia', (query: string) => ({ ...original(query), matches: true }))
  })

  it('goes in the right pane, with the list in sight and nothing marked', async () => {
    act(() => openMessages())
    renderWithIntl(<MessagesWindow />)
    const row = await screen.findByRole('button', { name: /@federico/ })
    await userEvent.click(row)
    await userEvent.click(screen.getByRole('button', { name: 'New message' }))

    expect(screen.getByText('compose')).toBeInTheDocument()
    expect(screen.queryByText(/^conversation /)).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: /@federico/ })).not.toHaveAttribute('aria-current')
    expect(screen.queryByRole('button', { name: 'Back to messages' })).not.toBeInTheDocument()

    await userEvent.click(screen.getByRole('button', { name: /@federico/ }))
    expect(screen.queryByText('compose')).not.toBeInTheDocument()
    expect(screen.getByText(`conversation existing ${CONVERSATION_ID}`)).toBeInTheDocument()
  })
})
