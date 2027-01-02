import type { RawConversation, RawDirectMessage } from '@/lib/api/contract'
import { mockCaller } from './auth'
import { daysAgo, hoursAgo, minutesAgo, mockId } from './fixtures/ids'
import { PROFILES } from './fixtures/users'
import { paginate } from './paginate'
import type { MockContext, MockResponse } from './types'

// Direct messages (E07 § /conversations, specs/direct-messages § 8), with the rules of DC-08. Every
// account gets its own copy of the same inbox, seeded on its first request and kept in this
// process's memory: a test with its own account never sees another's sends, accepts or blocks.
//
// Following is stateless in the mocks (a follow is a join, specs/community-first), so who follows
// whom here is fixed: the caller follows everyone but NOT_FOLLOWED, and only federico and maria (or whoever
// accepted a request) follows back.

const error = (status: number, code: string): MockResponse => ({
  status,
  body: { error: { code, message: code } },
})

const NOT_FOLLOWED = new Set(['macropilar'])
export const MESSAGES_PAGE = 50
const RATE_LIMIT = 30

type Person = (typeof PROFILES)[number]
const person = (username: string): Person => PROFILES.find((each) => each.username === username)!

/** A deleted account (DM-21): only its id survives. */
export const DELETED_USER_ID = mockId(12, 900)

type Stored = {
  id: string
  otherId: string
  /** The other account was deleted. */
  deleted: boolean
  request: 'SENT' | 'RECEIVED' | null
  messages: RawDirectMessage[] // oldest first
  /** How many of the other's last messages the caller has not read. */
  unread: number
  createdAt: string
}

type Inbox = {
  conversations: Stored[]
  /** Accounts the caller blocked: they disappear from the inbox and nobody writes. */
  blocked: Set<string>
  /** Accounts that follow the caller because a request was accepted, or federico and maria. */
  followers: Set<string>
  /** When each of the caller's last sends happened, for the rate limit. */
  sends: number[]
  next: number
}

// On globalThis: Next builds the Route Handler of the icon's number apart from the pages and their
// Server Actions, each with its own copy of this module. One process, one set of inboxes.
const shared = globalThis as typeof globalThis & { asinkoMockInboxes?: Map<string, Inbox> }
const INBOXES = (shared.asinkoMockInboxes ??= new Map<string, Inbox>())

/** Deterministic ids per account and conversation: `mockId(12, n)` for conversations, 13 messages. */
export const SEEDED = {
  federico: mockId(12, 1),
  maria: mockId(12, 2),
  jeppe: mockId(12, 3),
  deleted: mockId(12, 4),
  quantsimula: mockId(12, 5),
} as const

function message(
  conversationId: string,
  n: number,
  senderId: string,
  body: string,
  createdAt: string,
): RawDirectMessage {
  return { id: mockId(13, n), conversationId, senderId, body, createdAt }
}

function seed(me: string): Inbox {
  const federico = person('federico').id
  const maria = person('maria').id
  const jeppe = person('jeppe').id
  const quant = person('quantsimula').id
  // Sixty with @federico: two pages of 50 (DM-13), the last two unread.
  const long = Array.from({ length: 60 }, (_, i) =>
    message(
      SEEDED.federico,
      i + 1,
      i % 2 ? me : federico,
      i === 59 ? 'Did you see $BTC today?' : `Message ${i + 1}`,
      minutesAgo(600 - i * 10 + 10),
    ),
  )
  long.push(message(SEEDED.federico, 61, federico, 'It broke the range 🚀', minutesAgo(5)))
  return {
    next: 100,
    blocked: new Set(),
    sends: [],
    followers: new Set([federico, maria]),
    conversations: [
      {
        id: SEEDED.federico,
        otherId: federico,
        deleted: false,
        request: null,
        messages: long,
        unread: 2,
        createdAt: daysAgo(3),
      },
      {
        id: SEEDED.maria,
        otherId: maria,
        deleted: false,
        request: null,
        messages: [
          message(
            SEEDED.maria,
            70,
            maria,
            'Here is my thesis: https://asinko.app/thesis',
            hoursAgo(5),
          ),
          message(SEEDED.maria, 71, me, 'Thanks, I will read it', hoursAgo(4)),
        ],
        unread: 0,
        createdAt: daysAgo(2),
      },
      {
        // DM-25: the caller's own request, still pending.
        id: SEEDED.jeppe,
        otherId: jeppe,
        deleted: false,
        request: 'SENT',
        messages: [message(SEEDED.jeppe, 80, me, 'Hi! Loved your last post', hoursAgo(20))],
        unread: 0,
        createdAt: hoursAgo(20),
      },
      {
        // DM-21: the other account was deleted (its messages too).
        id: SEEDED.deleted,
        otherId: DELETED_USER_ID,
        deleted: true,
        request: null,
        messages: [message(SEEDED.deleted, 85, me, 'Are you still around?', daysAgo(1))],
        unread: 0,
        createdAt: daysAgo(4),
      },
      {
        // DM-22: a request received, with a link (the anti-scam notice).
        id: SEEDED.quantsimula,
        otherId: quant,
        deleted: false,
        request: 'RECEIVED',
        messages: [
          message(
            SEEDED.quantsimula,
            90,
            quant,
            'Join my signals group: https://example.com/signals',
            hoursAgo(2),
          ),
        ],
        unread: 1,
        createdAt: hoursAgo(2),
      },
    ],
  }
}

function inboxOf(me: string): Inbox {
  let inbox = INBOXES.get(me)
  if (!inbox) {
    inbox = seed(me)
    INBOXES.set(me, inbox)
  }
  return inbox
}

/**
 * Whom an account of its own (an e2e's) follows, as this mock says: everyone but NOT_FOLLOWED
 * (specs/message-compose DNM-5), so "New message" lists the people it can write to.
 */
export function messagingFollows(me: string): string[] {
  return PROFILES.filter((each) => each.id !== me && !NOT_FOLLOWED.has(each.username)).map(
    (each) => each.id,
  )
}

/** Whom the caller blocked from the messages: `following` leaves them out (NM-09). */
export function blockedInMessages(me: string, userId: string): boolean {
  return INBOXES.get(me)?.blocked.has(userId) ?? false
}

/** Forget every account's inbox: for the tests. */
export function resetMockMessages() {
  INBOXES.clear()
}

const follows = (username: string | undefined) => !username || !NOT_FOLLOWED.has(username)

function toRaw(inbox: Inbox, stored: Stored): RawConversation {
  const other = PROFILES.find((each) => each.id === stored.otherId)
  const last = stored.messages.at(-1) ?? null
  return {
    id: stored.id,
    otherUser: stored.deleted
      ? { id: stored.otherId, username: '', displayName: null, avatarUrl: null, deleted: true }
      : {
          id: stored.otherId,
          username: other?.username ?? '',
          displayName: other?.displayName ?? null,
          avatarUrl: other?.avatarUrl ?? null,
          deleted: false,
        },
    requestState: stored.request,
    lastMessage: last,
    unreadCount: stored.unread,
    isMutualFollow:
      !stored.deleted && follows(other?.username) && inbox.followers.has(stored.otherId),
    lastMessageAt: last?.createdAt ?? null,
    createdAt: stored.createdAt,
  }
}

const byLast = (a: Stored, b: Stored) =>
  (b.messages.at(-1)?.createdAt ?? b.createdAt).localeCompare(
    a.messages.at(-1)?.createdAt ?? a.createdAt,
  )

function visible(inbox: Inbox): Stored[] {
  return inbox.conversations.filter((each) => !inbox.blocked.has(each.otherId))
}

function find(inbox: Inbox, id: string | undefined): Stored | undefined {
  return visible(inbox).find((each) => each.id === id)
}

/** GET /conversations: with a message, newest first; the requests received are elsewhere. */
export function listConversations({ query, accessToken }: MockContext): MockResponse {
  const inbox = inboxOf(mockCaller(accessToken))
  const items = visible(inbox)
    .filter((each) => each.messages.length > 0 && each.request !== 'RECEIVED')
    .sort(byLast)
  const page = paginate(items, query.cursor)
  return { status: 200, body: { ...page, items: page.items.map((each) => toRaw(inbox, each)) } }
}

/** GET /conversations/requests: received and pending. */
export function listRequests({ query, accessToken }: MockContext): MockResponse {
  const inbox = inboxOf(mockCaller(accessToken))
  const items = visible(inbox)
    .filter((each) => each.request === 'RECEIVED')
    .sort(byLast)
  const page = paginate(items, query.cursor)
  return { status: 200, body: { ...page, items: page.items.map((each) => toRaw(inbox, each)) } }
}

export function countMessagesUnread({ accessToken }: MockContext): MockResponse {
  const inbox = inboxOf(mockCaller(accessToken))
  const open = visible(inbox).filter((each) => each.request !== 'RECEIVED')
  return {
    status: 200,
    body: {
      conversations: open.filter((each) => each.unread > 0).length,
      messages: open.reduce((sum, each) => sum + each.unread, 0),
      requests: visible(inbox).filter((each) => each.request === 'RECEIVED').length,
    },
  }
}

/** POST /conversations: 201 created, 200 when it existed; a request when not followed back. */
export function openConversation({ body, accessToken }: MockContext): MockResponse {
  const me = mockCaller(accessToken)
  const { userId, targetUserId } = (body ?? {}) as { userId?: unknown; targetUserId?: unknown }
  if (userId !== me) return error(403, 'USER_MISMATCH')
  const inbox = inboxOf(me)
  const target = PROFILES.find((each) => each.id === targetUserId)
  if (!target || target.id === me) return error(404, 'NOT_FOUND')
  if (inbox.blocked.has(target.id)) return error(403, 'BLOCKED')
  if (!follows(target.username)) return error(403, 'NOT_FOLLOWING')
  const existing = inbox.conversations.find((each) => each.otherId === target.id && !each.deleted)
  if (existing) return { status: 200, body: toRaw(inbox, existing) }
  const created: Stored = {
    id: mockId(14, inbox.next++),
    otherId: target.id,
    deleted: false,
    request: inbox.followers.has(target.id) ? null : 'SENT',
    messages: [],
    unread: 0,
    createdAt: new Date().toISOString(),
  }
  inbox.conversations.push(created)
  return { status: 201, body: toRaw(inbox, created) }
}

export function getConversation({ params, accessToken }: MockContext): MockResponse {
  const inbox = inboxOf(mockCaller(accessToken))
  const stored = find(inbox, params.id)
  return stored ? { status: 200, body: toRaw(inbox, stored) } : error(404, 'NOT_FOUND')
}

/** Newest first, 50 a page. */
export function listMessages({ params, query, accessToken }: MockContext): MockResponse {
  const inbox = inboxOf(mockCaller(accessToken))
  const stored = find(inbox, params.id)
  if (!stored) return error(404, 'NOT_FOUND')
  return {
    status: 200,
    body: paginate([...stored.messages].reverse(), query.cursor, MESSAGES_PAGE),
  }
}

export function sendMessage({ params, body, accessToken }: MockContext): MockResponse {
  const me = mockCaller(accessToken)
  const { userId, body: text } = (body ?? {}) as { userId?: unknown; body?: unknown }
  if (userId !== me) return error(403, 'USER_MISMATCH')
  const inbox = inboxOf(me)
  const stored = find(inbox, params.id)
  if (!stored) return error(404, 'NOT_FOUND')
  if (typeof text !== 'string' || !text.trim() || text.length > 2000) {
    return error(422, 'VALIDATION_ERROR')
  }
  if (stored.deleted) return error(403, 'RECIPIENT_UNAVAILABLE')
  const other = PROFILES.find((each) => each.id === stored.otherId)
  if (!follows(other?.username)) return error(403, 'NOT_FOLLOWING')
  if (stored.request === 'SENT' && stored.messages.length > 0) {
    return error(403, 'REQUEST_PENDING')
  }
  if (stored.request === 'RECEIVED') return error(403, 'REQUEST_PENDING')
  const now = Date.now()
  inbox.sends = inbox.sends.filter((at) => now - at < 60_000)
  if (inbox.sends.length >= RATE_LIMIT) return error(429, 'RATE_LIMITED')
  inbox.sends.push(now)
  const sent: RawDirectMessage = {
    id: mockId(15, inbox.next++),
    conversationId: stored.id,
    senderId: me,
    body: text,
    createdAt: new Date(now).toISOString(),
  }
  stored.messages.push(sent)
  return { status: 201, body: sent }
}

export function readConversation({ params, accessToken }: MockContext): MockResponse {
  const stored = find(inboxOf(mockCaller(accessToken)), params.id)
  if (!stored) return error(404, 'NOT_FOUND')
  stored.unread = 0
  return { status: 204 }
}

/** Accepting follows the sender back: the conversation is a normal one from then on. */
export function acceptRequest({ params, accessToken }: MockContext): MockResponse {
  const inbox = inboxOf(mockCaller(accessToken))
  const stored = find(inbox, params.id)
  if (!stored || stored.request !== 'RECEIVED') return error(404, 'NOT_FOUND')
  stored.request = null
  inbox.followers.add(stored.otherId)
  return { status: 200, body: toRaw(inbox, stored) }
}

/** Silent: the sender is never told. */
export function declineRequest({ params, accessToken }: MockContext): MockResponse {
  const inbox = inboxOf(mockCaller(accessToken))
  const stored = find(inbox, params.id)
  if (!stored || stored.request !== 'RECEIVED') return error(404, 'NOT_FOUND')
  inbox.conversations = inbox.conversations.filter((each) => each !== stored)
  return { status: 204 }
}

/** PUT /users/{userId}/block/{targetUserId} (E01): here, only what it does to the messages. */
export function blockUser({ params, accessToken }: MockContext): MockResponse {
  const me = mockCaller(accessToken)
  if (params.userId !== me) return error(403, 'USER_MISMATCH')
  if (!PROFILES.some((each) => each.id === params.targetUserId)) return error(404, 'NOT_FOUND')
  inboxOf(me).blocked.add(params.targetUserId!)
  return { status: 200, body: { blocked: true } }
}
