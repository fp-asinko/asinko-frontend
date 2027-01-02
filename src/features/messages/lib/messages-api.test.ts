// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from 'vitest'
import {
  acceptRequest,
  blockUser,
  declineRequest,
  getConversation,
  getConversations,
  getMessages,
  getFollowing,
  getMessagesUnread,
  getRequests,
  markRead,
  openConversation,
  sendMessage,
} from './messages-api'

const api = vi.hoisted(() => ({
  apiRequest: vi.fn(),
  invalidInput: (endpoint: string) => ({ ok: false, code: 'INVALID', endpoint }),
  dropped: vi.fn(),
}))
vi.mock('@/lib/api', async () => {
  const { keepValidItems } = await import('@/lib/api/helpers')
  const { noContentSchema } = await import('@/lib/api/schemas')
  return {
    ...api,
    noContentSchema,
    keepValidItems: (items: unknown[], schema: never) => keepValidItems(items, schema, api.dropped),
  }
})

const id = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`
const ME = id(1)
const OTHER = id(2)
const CONVERSATION = id(10)
const at = (minute: number) => `2026-12-01T10:${String(minute).padStart(2, '0')}:00.000Z`
const raw = (n: number, senderId: string) => ({
  id: id(100 + n),
  conversationId: CONVERSATION,
  senderId,
  body: `m${n}`,
  createdAt: at(n),
})
const conversation = {
  id: CONVERSATION,
  otherUser: {
    id: OTHER,
    username: 'maria',
    displayName: 'María',
    avatarUrl: 'javascript:alert(1)',
    deleted: false,
  },
  requestState: 'RECEIVED',
  lastMessage: raw(3, OTHER),
  unreadCount: 1,
  isMutualFollow: false,
  lastMessageAt: at(3),
  createdAt: at(0),
}
const ok = (data: unknown) => ({ ok: true, data })

describe('messages-api', () => {
  beforeEach(() => vi.resetAllMocks())

  it('maps the inbox for the session, keeping the valid items', async () => {
    api.apiRequest.mockResolvedValue(
      ok({ items: [conversation, { id: 'broken' }], nextCursor: 'c2' }),
    )
    const result = await getConversations(ME)
    expect(result).toEqual({
      ok: true,
      data: {
        items: [
          {
            id: CONVERSATION,
            other: { id: OTHER, username: 'maria', displayName: 'María', avatarUrl: null },
            request: 'received',
            lastMessage: { body: 'm3', mine: false, at: at(3) },
            unread: 1,
            mutual: false,
            lastAt: at(3),
          },
        ],
        nextCursor: 'c2',
      },
    })
    expect(api.dropped).toHaveBeenCalled()
    expect(api.apiRequest).toHaveBeenCalledWith(
      expect.objectContaining({ method: 'GET', path: '/api/v1/conversations', query: undefined }),
    )
  })

  it('hides who a deleted account was (DM-21)', async () => {
    api.apiRequest.mockResolvedValue(
      ok({ ...conversation, otherUser: { ...conversation.otherUser, deleted: true } }),
    )
    const result = await getConversation(ME, CONVERSATION)
    expect(result.ok && result.data.other).toEqual({
      id: OTHER,
      username: null,
      displayName: null,
      avatarUrl: null,
    })
  })

  it('asks for the requests with the cursor, and refuses a bad one before the network', async () => {
    api.apiRequest.mockResolvedValue(ok({ items: [], nextCursor: null }))
    await getRequests(ME, 'abc=')
    expect(api.apiRequest).toHaveBeenCalledWith(
      expect.objectContaining({
        path: '/api/v1/conversations/requests',
        query: { cursor: 'abc=' },
      }),
    )
    api.apiRequest.mockClear()
    expect(await getRequests(ME, 'a b')).toMatchObject({ ok: false, code: 'INVALID' })
    expect(await getConversation(ME, 'nope')).toMatchObject({ ok: false, code: 'INVALID' })
    expect(await getMessages(ME, CONVERSATION, '../x')).toMatchObject({ ok: false })
    expect(await openConversation(ME, 'x')).toMatchObject({ ok: false })
    expect(await sendMessage(ME, 'x', 'hi')).toMatchObject({ ok: false })
    expect(await markRead('x')).toMatchObject({ ok: false })
    expect(await acceptRequest(ME, 'x')).toMatchObject({ ok: false })
    expect(await declineRequest(ME, 'x')).toMatchObject({ ok: false })
    expect(await blockUser(ME, 'x')).toMatchObject({ ok: false })
    expect(api.apiRequest).not.toHaveBeenCalled()
  })

  it('turns the messages oldest first, marking the session’s own (DM-13)', async () => {
    api.apiRequest.mockResolvedValue(
      ok({ items: [raw(2, ME), raw(1, OTHER)], nextCursor: 'older' }),
    )
    expect(await getMessages(ME, CONVERSATION)).toEqual({
      ok: true,
      data: {
        items: [
          { id: id(101), body: 'm1', mine: false, at: at(1) },
          { id: id(102), body: 'm2', mine: true, at: at(2) },
        ],
        nextCursor: 'older',
      },
    })
  })

  it('writes with the session’s userId', async () => {
    api.apiRequest.mockResolvedValueOnce(ok(conversation))
    await openConversation(ME, OTHER)
    expect(api.apiRequest).toHaveBeenLastCalledWith(
      expect.objectContaining({ method: 'POST', body: { userId: ME, targetUserId: OTHER } }),
    )
    api.apiRequest.mockResolvedValueOnce(ok(raw(4, ME)))
    expect(await sendMessage(ME, CONVERSATION, 'hi')).toMatchObject({
      ok: true,
      data: { mine: true },
    })
    expect(api.apiRequest).toHaveBeenLastCalledWith(
      expect.objectContaining({ params: { id: CONVERSATION }, body: { userId: ME, body: 'hi' } }),
    )
    api.apiRequest.mockResolvedValueOnce(ok(undefined))
    expect(await markRead(CONVERSATION)).toEqual({ ok: true, data: null })
    api.apiRequest.mockResolvedValueOnce(ok({ ...conversation, requestState: null }))
    expect(await acceptRequest(ME, CONVERSATION)).toMatchObject({ data: { request: null } })
    api.apiRequest.mockResolvedValueOnce(ok(undefined))
    expect(await declineRequest(ME, CONVERSATION)).toEqual({ ok: true, data: null })
    api.apiRequest.mockResolvedValueOnce(ok({ blocked: true }))
    expect(await blockUser(ME, OTHER)).toEqual({ ok: true, data: null })
    expect(api.apiRequest).toHaveBeenLastCalledWith(
      expect.objectContaining({ params: { userId: ME, targetUserId: OTHER } }),
    )
  })

  it('passes failures through', async () => {
    const failure = { ok: false, code: 'REQUEST_PENDING', errorKey: 'api.errors.REQUEST_PENDING' }
    api.apiRequest.mockResolvedValue(failure)
    expect(await getConversations(ME)).toBe(failure)
    expect(await getConversation(ME, CONVERSATION)).toBe(failure)
    expect(await getMessages(ME, CONVERSATION)).toBe(failure)
    expect(await openConversation(ME, OTHER)).toBe(failure)
    expect(await sendMessage(ME, CONVERSATION, 'hi')).toBe(failure)
    expect(await markRead(CONVERSATION)).toBe(failure)
    expect(await acceptRequest(ME, CONVERSATION)).toBe(failure)
    expect(await declineRequest(ME, CONVERSATION)).toBe(failure)
    expect(await blockUser(ME, OTHER)).toBe(failure)
    expect(await getMessagesUnread()).toBe(failure)
  })

  describe('getFollowing (specs/message-compose DNM-2, DNM-3)', () => {
    const person = (n: number, username: string, displayName: string | null) => ({
      id: id(200 + n),
      username,
      displayName,
      avatarUrl: n === 1 ? 'javascript:alert(1)' : null,
      accuracyRate: 0.7,
      isFollowedByViewer: true,
      isFavorite: n === 1,
    })
    const people = [person(1, 'maria', ' María Gómez '), person(2, 'quant', null)]

    it('asks for the session user, maps to what opens a conversation and keeps valid items', async () => {
      api.apiRequest.mockResolvedValue(
        ok({ items: [...people, { id: 'broken' }], nextCursor: 'c2' }),
      )
      expect(await getFollowing(ME)).toEqual({
        ok: true,
        data: {
          items: [
            { userId: id(201), username: 'maria', displayName: 'María Gómez', avatarUrl: null },
            { userId: id(202), username: 'quant', displayName: null, avatarUrl: null },
          ],
          nextCursor: 'c2',
        },
      })
      expect(api.apiRequest).toHaveBeenCalledWith(
        expect.objectContaining({
          path: '/api/v1/users/:userId/following',
          params: { userId: ME },
          query: undefined,
        }),
      )
      expect(api.dropped).toHaveBeenCalled()
    })

    it('sends q, cleaned, with the cursor (P-081)', async () => {
      api.apiRequest.mockResolvedValue(ok({ items: [], nextCursor: null }))
      await getFollowing(ME, { q: '  @mar ', cursor: 'c2' })
      expect(api.apiRequest).toHaveBeenCalledWith(
        expect.objectContaining({ query: { q: 'mar', cursor: 'c2' } }),
      )
    })

    it('filters what a backend without P-081 sends back', async () => {
      api.apiRequest.mockResolvedValue(ok({ items: people, nextCursor: null }))
      const result = await getFollowing(ME, { q: 'GOMEZ' })
      expect(result.ok && result.data.items.map((each) => each.username)).toEqual(['maria'])
    })

    it('checks the id and the cursor before the network', async () => {
      expect((await getFollowing('x')).ok).toBe(false)
      expect((await getFollowing(ME, { cursor: 'bad cursor' })).ok).toBe(false)
      expect(api.apiRequest).not.toHaveBeenCalled()
    })

    it('passes a failure through', async () => {
      const failure = { ok: false, errorKey: 'api.errors.UNAVAILABLE' }
      api.apiRequest.mockResolvedValue(failure)
      expect(await getFollowing(ME)).toBe(failure)
    })
  })
})
