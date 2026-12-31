import { act, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  closeMessages,
  isBlockedHere,
  openMessages,
  setMessagesUnread,
  startMessagesPolling,
} from '@/lib/messages/messages-store'
import { renderWithIntl } from '@/test/render-with-intl'
import { conversation, CONVERSATION_ID, FEDERICO_ID, message } from '../messages.fixtures'
import type { Conversation } from '../messages.types'
import { ConversationView } from './conversation-view'

vi.mock('@/i18n/navigation', () => import('@/test/navigation-mock'))
const actions = vi.hoisted(() => ({
  loadConversation: vi.fn(),
  loadMessages: vi.fn(),
  markConversationRead: vi.fn(),
  sendDirectMessage: vi.fn(),
  acceptMessageRequest: vi.fn(),
  declineMessageRequest: vi.fn(),
  blockFromMessages: vi.fn(),
  notify: vi.fn(),
}))
vi.mock('../actions/conversation.action', () => ({
  loadConversation: actions.loadConversation,
  loadMessages: actions.loadMessages,
  markConversationRead: actions.markConversationRead,
}))
vi.mock('../actions/send-message.action', () => ({ sendDirectMessage: actions.sendDirectMessage }))
vi.mock('../actions/requests.action', () => ({
  acceptMessageRequest: actions.acceptMessageRequest,
  declineMessageRequest: actions.declineMessageRequest,
  blockFromMessages: actions.blockFromMessages,
}))
vi.mock('@/components/organisms/toaster/notify', () => ({ notify: actions.notify }))

const onGone = vi.fn()
const onLeft = vi.fn()

function loaded(over: Partial<Conversation> = {}, items = [message(1), message(2)], next = null) {
  actions.loadConversation.mockResolvedValue({
    ok: true,
    data: { conversation: conversation(over), page: { items, nextCursor: next } },
  })
}

function renderView(
  mode: Parameters<typeof ConversationView>[0]['mode'] = {
    kind: 'existing',
    id: CONVERSATION_ID,
  },
) {
  return renderWithIntl(
    <ConversationView
      mode={mode}
      back={<button type="button">Back</button>}
      close={<button type="button">Close</button>}
      onGone={onGone}
      onLeft={onLeft}
    />,
  )
}

let stop: () => void
beforeEach(() => {
  vi.resetAllMocks()
  vi.stubGlobal(
    'fetch',
    vi.fn(() => new Promise(() => {})),
  )
  actions.markConversationRead.mockResolvedValue({ ok: true, data: null })
  stop = startMessagesPolling()
})
afterEach(() => {
  closeMessages()
  stop()
  vi.unstubAllGlobals()
})

describe('ConversationView (DM-12 to DM-28)', () => {
  it('shows who and the messages, and marks them read', async () => {
    loaded({ unread: 2 })
    renderView()

    const log = await screen.findByRole('log', { name: 'Messages with @federico' })
    expect(log).toHaveTextContent('Message 1')
    expect(screen.getByRole('link', { name: '@federico' })).toHaveAttribute(
      'href',
      '/user/federico',
    )
    expect(screen.queryByText(/isn't a mutual contact/)).not.toBeInTheDocument()
    expect(actions.markConversationRead).toHaveBeenCalledWith(CONVERSATION_ID)
  })

  it('warns when the person is not a mutual contact (DM-17)', async () => {
    loaded({ mutual: false })
    renderView()
    expect(await screen.findByText(/isn't a mutual contact/)).toBeInTheDocument()
  })

  it('sends at once and confirms it (DM-19)', async () => {
    loaded()
    actions.sendDirectMessage.mockResolvedValue({
      ok: true,
      data: { message: message(9, { body: 'Hi there', mine: true }), conversation: null },
    })
    renderView()
    await userEvent.type(await screen.findByRole('textbox'), 'Hi there{Enter}')

    expect(actions.sendDirectMessage).toHaveBeenCalledWith({
      conversationId: CONVERSATION_ID,
      body: 'Hi there',
    })
    expect(await screen.findByText('Hi there')).toBeInTheDocument()
    await waitFor(() => expect(screen.queryByText('Sending…')).not.toBeInTheDocument())
  })

  it('closes the composer when the backend refuses for good (DM-20)', async () => {
    loaded()
    actions.sendDirectMessage.mockResolvedValue({ ok: false, error: 'api.errors.BLOCKED' })
    renderView()
    await userEvent.type(await screen.findByRole('textbox'), 'Hi{Enter}')

    expect(await screen.findByText("You can't message each other.")).toBeInTheDocument()
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument()
    expect(screen.getByText(/Not sent/)).toBeInTheDocument()
  })

  it('keeps the composer after a passing failure, and retries', async () => {
    loaded()
    actions.sendDirectMessage
      .mockResolvedValueOnce({ ok: false, error: 'api.errors.RATE_LIMITED' })
      .mockResolvedValueOnce({
        ok: true,
        data: { message: message(9, { body: 'Hi', mine: true }), conversation: null },
      })
    renderView()
    await userEvent.type(await screen.findByRole('textbox'), 'Hi{Enter}')

    expect(await screen.findByRole('alert')).toHaveTextContent('sending a lot of messages')
    await userEvent.click(screen.getByRole('button', { name: 'Retry' }))
    await waitFor(() => expect(screen.queryByText(/Not sent/)).not.toBeInTheDocument())
    expect(actions.sendDirectMessage).toHaveBeenCalledTimes(2)
  })

  it('writes to someone new by their id (DM-27)', async () => {
    actions.sendDirectMessage.mockResolvedValue({
      ok: true,
      data: { message: message(1, { body: 'Hello', mine: true }), conversation: conversation() },
    })
    renderView({
      kind: 'new',
      target: { userId: FEDERICO_ID, username: 'federico', displayName: null, avatarUrl: null },
    })
    expect(screen.getByText('Say hi to @federico.')).toBeInTheDocument()
    expect(screen.getByText(/If @federico doesn't follow you/)).toBeInTheDocument()
    await userEvent.type(screen.getByRole('textbox'), 'Hello{Enter}')
    expect(actions.sendDirectMessage).toHaveBeenCalledWith({
      targetUserId: FEDERICO_ID,
      body: 'Hello',
    })
  })

  it('waits for an answer to a request sent (DM-20)', async () => {
    loaded({ request: 'sent', mutual: false }, [message(2)])
    renderView()
    expect(await screen.findByText("Pending: @federico hasn't accepted yet.")).toBeInTheDocument()
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument()
  })

  it('cannot write to a deleted account (DM-21)', async () => {
    loaded({ other: { id: FEDERICO_ID, username: null, displayName: null, avatarUrl: null } })
    renderView()
    expect(await screen.findByText('This account no longer exists.')).toBeInTheDocument()
    expect(screen.getByText('Deleted account')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'More options' })).not.toBeInTheDocument()
  })

  it('accepts a request and opens the composer (DM-22, DM-23)', async () => {
    loaded({ request: 'received', mutual: false })
    actions.acceptMessageRequest.mockResolvedValue({
      ok: true,
      data: conversation({ request: null, mutual: true }),
    })
    renderView()
    await userEvent.click(await screen.findByRole('button', { name: 'Accept' }))
    expect(await screen.findByRole('textbox')).toBeInTheDocument()
  })

  it('declines a request after confirming (DM-24)', async () => {
    loaded({ request: 'received', mutual: false })
    actions.declineMessageRequest.mockResolvedValue({ ok: true, data: null })
    renderView()
    await userEvent.click(await screen.findByRole('button', { name: 'Decline' }))
    const dialog = await screen.findByRole('alertdialog', { name: "Decline @federico's request?" })
    await userEvent.click(within(dialog).getByRole('button', { name: 'Decline' }))

    expect(actions.declineMessageRequest).toHaveBeenCalledWith(CONVERSATION_ID)
    await waitFor(() => expect(onLeft).toHaveBeenCalledWith('Request declined'))
  })

  it('blocks from the "⋯" after confirming (DM-28)', async () => {
    loaded()
    actions.blockFromMessages.mockResolvedValue({ ok: true, data: null })
    renderView()
    await userEvent.click(await screen.findByRole('button', { name: 'More options' }))
    await userEvent.click(await screen.findByRole('menuitem', { name: 'Block' }))
    await screen.findByText('Block @federico?')
    await userEvent.click(screen.getByRole('button', { name: 'Block' }))

    expect(actions.blockFromMessages).toHaveBeenCalledWith(FEDERICO_ID)
    await waitFor(() => expect(onLeft).toHaveBeenCalledWith('You blocked @federico'))
    // "New message" leaves them out from now on (specs/message-compose DNM-2).
    expect(isBlockedHere(FEDERICO_ID)).toBe(true)
  })

  it('tells the reader when blocking fails', async () => {
    loaded()
    actions.blockFromMessages.mockResolvedValue({ ok: false, error: 'api.errors.UNAVAILABLE' })
    renderView()
    await userEvent.click(await screen.findByRole('button', { name: 'More options' }))
    await userEvent.click(await screen.findByRole('menuitem', { name: 'Block' }))
    await userEvent.click(await screen.findByRole('button', { name: 'Block' }))
    await waitFor(() =>
      expect(actions.notify).toHaveBeenCalledWith({
        message: 'Something went wrong. Try again.',
        kind: 'error',
      }),
    )
  })

  it('goes back when the conversation is gone, and offers a retry on an error', async () => {
    actions.loadConversation.mockResolvedValueOnce({ ok: false, error: 'api.errors.NOT_FOUND' })
    const { unmount } = renderView()
    await waitFor(() => expect(onGone).toHaveBeenCalled())
    unmount()

    actions.loadConversation.mockResolvedValueOnce({ ok: false, error: 'api.errors.UNAVAILABLE' })
    renderView()
    expect(await screen.findByText("Couldn't open this conversation")).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Back' })).toBeInTheDocument()
    loaded()
    await userEvent.click(screen.getByRole('button', { name: 'Try again' }))
    expect(await screen.findByRole('log')).toHaveTextContent('Message 2')
  })

  it('loads earlier messages above (DM-13)', async () => {
    loaded({}, [message(5), message(6)], 'cursor-1' as never)
    actions.loadMessages.mockResolvedValue({
      ok: true,
      data: { items: [message(3), message(4)], nextCursor: null },
    })
    renderView()
    await userEvent.click(await screen.findByRole('button', { name: 'Load earlier messages' }))

    expect(actions.loadMessages).toHaveBeenCalledWith({ id: CONVERSATION_ID, cursor: 'cursor-1' })
    await waitFor(() =>
      expect(
        screen.queryByRole('button', { name: 'Load earlier messages' }),
      ).not.toBeInTheDocument(),
    )
    expect(screen.getByRole('log').textContent).toMatch(/Message 3.*Message 4.*Message 5/)
    // The button went away with the last page: the focus stays in the conversation.
    expect(screen.getByRole('log')).toHaveFocus()
  })

  it('brings what arrives while it is open (DM-15)', async () => {
    loaded()
    act(() => {
      openMessages()
      setMessagesUnread({ count: 1, messages: 1, requests: 0 })
    })
    renderView()
    await screen.findByRole('log')
    actions.loadMessages.mockResolvedValue({
      ok: true,
      data: {
        items: [message(1), message(2), message(3, { body: 'Fresh one' })],
        nextCursor: null,
      },
    })
    act(() => setMessagesUnread({ count: 1, messages: 2, requests: 0 }))

    expect(await screen.findByText('Fresh one')).toBeInTheDocument()
    expect(actions.markConversationRead).toHaveBeenCalledWith(CONVERSATION_ID)
  })
})
