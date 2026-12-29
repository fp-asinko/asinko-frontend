// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { loadConversation, loadMessages, markConversationRead } from './conversation.action'
import { loadInbox, loadRequests } from './inbox.action'
import { findConversationWith } from './open-conversation-with.action'
import { acceptMessageRequest, blockFromMessages, declineMessageRequest } from './requests.action'
import { sendDirectMessage } from './send-message.action'

const deps = vi.hoisted(() => ({
  getViewer: vi.fn(),
  getConversations: vi.fn(),
  getRequests: vi.fn(),
  getConversation: vi.fn(),
  getMessages: vi.fn(),
  markRead: vi.fn(),
  openConversation: vi.fn(),
  sendMessage: vi.fn(),
  acceptRequest: vi.fn(),
  declineRequest: vi.fn(),
  blockUser: vi.fn(),
}))
vi.mock('@/lib/session', () => ({ getViewer: deps.getViewer }))
vi.mock('../lib/messages-api', () => deps)

const id = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`
const ME = id(1)
const OTHER = id(2)
const CONVERSATION = id(10)
const INVALID = { ok: false, error: 'api.errors.INVALID' }
const GUEST = { ok: false, error: 'api.errors.UNAUTHENTICATED' }
const page = { items: [], nextCursor: null }
const ok = (data: unknown) => ({ ok: true, data })
const failure = (code: string) => ({ ok: false, errorKey: `api.errors.${code}` })
const conversation = (otherId: string) => ({ id: CONVERSATION, other: { id: otherId } })

describe('the direct messages actions', () => {
  beforeEach(() => {
    vi.resetAllMocks()
    deps.getViewer.mockResolvedValue({ id: ME, username: 'demo' })
  })

  it('refuses invalid input before anything else', async () => {
    expect(await loadInbox(42)).toEqual(INVALID)
    expect(await loadConversation('x')).toEqual(INVALID)
    expect(await loadMessages({ id: 'x' })).toEqual(INVALID)
    expect(await markConversationRead(null)).toEqual(INVALID)
    expect(await sendDirectMessage({ conversationId: CONVERSATION, body: '  ' })).toEqual(INVALID)
    expect(await sendDirectMessage({ conversationId: CONVERSATION, userId: OTHER })).toEqual(
      INVALID,
    )
    expect(await acceptMessageRequest('x')).toEqual(INVALID)
    expect(await declineMessageRequest('x')).toEqual(INVALID)
    expect(await blockFromMessages('x')).toEqual(INVALID)
    expect(await findConversationWith('x')).toEqual(INVALID)
    expect(deps.getViewer).not.toHaveBeenCalled()
  })

  it('asks for a session', async () => {
    deps.getViewer.mockResolvedValue(null)
    expect(await loadInbox()).toEqual(GUEST)
    expect(await loadRequests()).toEqual(GUEST)
    expect(await loadConversation(CONVERSATION)).toEqual(GUEST)
    expect(await loadMessages({ id: CONVERSATION })).toEqual(GUEST)
    expect(await markConversationRead(CONVERSATION)).toEqual(GUEST)
    expect(await sendDirectMessage({ conversationId: CONVERSATION, body: 'hi' })).toEqual(GUEST)
    expect(await acceptMessageRequest(CONVERSATION)).toEqual(GUEST)
    expect(await declineMessageRequest(CONVERSATION)).toEqual(GUEST)
    expect(await blockFromMessages(OTHER)).toEqual(GUEST)
    expect(await findConversationWith(OTHER)).toEqual(GUEST)
  })

  it('reads as the session’s user and passes the error keys on', async () => {
    deps.getConversations.mockResolvedValue(ok(page))
    expect(await loadInbox('c1')).toEqual(ok(page))
    expect(deps.getConversations).toHaveBeenCalledWith(ME, 'c1')
    deps.getRequests.mockResolvedValue(failure('UNAVAILABLE'))
    expect(await loadRequests()).toEqual({ ok: false, error: 'api.errors.UNAVAILABLE' })

    deps.getMessages.mockResolvedValue(ok(page))
    expect(await loadMessages({ id: CONVERSATION, cursor: 'older' })).toEqual(ok(page))
    expect(deps.getMessages).toHaveBeenCalledWith(ME, CONVERSATION, 'older')
    deps.markRead.mockResolvedValue(ok(null))
    expect(await markConversationRead(CONVERSATION)).toEqual(ok(null))
  })

  it('opens a conversation with its messages, or says why not', async () => {
    deps.getConversation.mockResolvedValue(ok(conversation(OTHER)))
    deps.getMessages.mockResolvedValue(ok(page))
    expect(await loadConversation(CONVERSATION)).toEqual(
      ok({ conversation: conversation(OTHER), page }),
    )
    deps.getConversation.mockResolvedValue(failure('NOT_FOUND'))
    expect(await loadConversation(CONVERSATION)).toEqual({
      ok: false,
      error: 'api.errors.NOT_FOUND',
    })
    deps.getConversation.mockResolvedValue(ok(conversation(OTHER)))
    deps.getMessages.mockResolvedValue(failure('UNAVAILABLE'))
    expect(await loadConversation(CONVERSATION)).toMatchObject({ ok: false })
  })

  it('sends to a conversation, or opens it with the first message (DM-27)', async () => {
    deps.sendMessage.mockResolvedValue(ok({ id: id(50) }))
    expect(await sendDirectMessage({ conversationId: CONVERSATION, body: 'hi' })).toEqual(
      ok({ message: { id: id(50) }, conversation: null }),
    )
    expect(deps.sendMessage).toHaveBeenCalledWith(ME, CONVERSATION, 'hi')
    expect(deps.openConversation).not.toHaveBeenCalled()

    deps.openConversation.mockResolvedValue(ok(conversation(OTHER)))
    expect(await sendDirectMessage({ targetUserId: OTHER, body: 'hello' })).toEqual(
      ok({ message: { id: id(50) }, conversation: conversation(OTHER) }),
    )
    expect(deps.openConversation).toHaveBeenCalledWith(ME, OTHER)

    deps.openConversation.mockResolvedValue(failure('NOT_FOLLOWING'))
    expect(await sendDirectMessage({ targetUserId: OTHER, body: 'hello' })).toEqual({
      ok: false,
      error: 'api.errors.NOT_FOLLOWING',
    })
    deps.sendMessage.mockResolvedValue(failure('REQUEST_PENDING'))
    expect(await sendDirectMessage({ conversationId: CONVERSATION, body: 'hi' })).toEqual({
      ok: false,
      error: 'api.errors.REQUEST_PENDING',
    })
  })

  it('accepts, declines and blocks as the session’s user', async () => {
    deps.acceptRequest.mockResolvedValue(ok(conversation(OTHER)))
    expect(await acceptMessageRequest(CONVERSATION)).toEqual(ok(conversation(OTHER)))
    expect(deps.acceptRequest).toHaveBeenCalledWith(ME, CONVERSATION)
    deps.declineRequest.mockResolvedValue(failure('NOT_FOUND'))
    expect(await declineMessageRequest(CONVERSATION)).toEqual({
      ok: false,
      error: 'api.errors.NOT_FOUND',
    })
    deps.blockUser.mockResolvedValue(ok(null))
    expect(await blockFromMessages(OTHER)).toEqual(ok(null))
    expect(deps.blockUser).toHaveBeenCalledWith(ME, OTHER)
    expect(await blockFromMessages(ME)).toEqual(INVALID)
  })

  it('finds the conversation with someone in the inbox or the requests', async () => {
    deps.getConversations.mockResolvedValue(ok({ items: [conversation(id(3))], nextCursor: null }))
    deps.getRequests.mockResolvedValue(ok({ items: [conversation(OTHER)], nextCursor: null }))
    expect(await findConversationWith(OTHER)).toEqual(ok(conversation(OTHER)))
    expect(await findConversationWith(id(4))).toEqual(ok(null))
    deps.getRequests.mockResolvedValue(failure('UNAVAILABLE'))
    expect(await findConversationWith(OTHER)).toEqual({
      ok: false,
      error: 'api.errors.UNAVAILABLE',
    })
  })
})
