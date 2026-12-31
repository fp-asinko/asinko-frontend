import 'server-only'
import { z } from 'zod'
import {
  apiRequest,
  invalidInput,
  keepValidItems,
  noContentSchema,
  type ApiResult,
} from '@/lib/api'
import {
  conversationPageSchema,
  conversationSchema,
  directMessagePageSchema,
  directMessageSchema,
  messagesUnreadSchema,
  userSummarySchema,
} from '@/lib/api/contract'
import { allowedImageUrl } from '@/lib/images'
import type { MessagesTarget } from '@/lib/messages/messages-store'
import type {
  Conversation,
  ConversationPage,
  Message,
  MessagePage,
  MessagesUnread,
} from '../messages.types'
import { cleanQuery, matchesPerson } from './match-person'
import { toConversation, toMessage } from './to-conversation'

// The direct messages (E07 § /conversations, specs/direct-messages). Ids and cursors are checked
// before the network (api-integration.md § Validar antes de la red). `me` is always the session's.

const cursorSchema = z.string().regex(/^[A-Za-z0-9_\-=.:]{1,512}$/)
const idSchema = z.uuid()

const validCursor = (cursor: string | undefined) =>
  cursor === undefined || cursorSchema.safeParse(cursor).success

const looseListSchema = z.object({ items: z.array(z.unknown()), nextCursor: z.string().nullable() })
const FOLLOWING = '/api/v1/users/:userId/following'

export type FollowingPage = { items: MessagesTarget[]; nextCursor: string | null }

/**
 * A page of the people you follow, to write to them (specs/message-compose DNM-2). `q` goes to the
 * backend (P-081) and what comes back is filtered here too, so a backend without P-081 gives the
 * same people (DNM-3). Only what opens a conversation reaches the browser.
 */
export async function getFollowing(
  me: string,
  { q = '', cursor }: { q?: string; cursor?: string } = {},
): Promise<ApiResult<FollowingPage>> {
  const endpoint = `GET ${FOLLOWING}`
  if (!idSchema.safeParse(me).success || !validCursor(cursor)) return invalidInput(endpoint)
  const term = cleanQuery(q)
  const query: Record<string, string> = {}
  if (term) query.q = term
  if (cursor) query.cursor = cursor
  const result = await apiRequest({
    method: 'GET',
    path: FOLLOWING,
    params: { userId: me },
    query: Object.keys(query).length > 0 ? query : undefined,
    schema: looseListSchema,
  })
  if (!result.ok) return result
  const items = keepValidItems(result.data.items, userSummarySchema, endpoint)
    .map((user) => ({
      userId: user.id,
      username: user.username,
      displayName: user.displayName?.trim() || null,
      avatarUrl: allowedImageUrl(user.avatarUrl),
    }))
    .filter((person) => matchesPerson(person, term))
  return { ok: true, data: { items, nextCursor: result.data.nextCursor } }
}

async function listOf(
  path: '/api/v1/conversations' | '/api/v1/conversations/requests',
  me: string,
  cursor?: string,
): Promise<ApiResult<ConversationPage>> {
  const endpoint = `GET ${path}`
  if (!validCursor(cursor)) return invalidInput(endpoint)
  const result = await apiRequest({
    method: 'GET',
    path,
    query: cursor ? { cursor } : undefined,
    schema: conversationPageSchema,
  })
  if (!result.ok) return result
  const items = keepValidItems(result.data.items, conversationSchema, endpoint)
  return {
    ok: true,
    data: {
      items: items.map((raw) => toConversation(raw, me)),
      nextCursor: result.data.nextCursor,
    },
  }
}

/** The inbox, newest first, 20 a page (DM-08). */
export function getConversations(me: string, cursor?: string) {
  return listOf('/api/v1/conversations', me, cursor)
}

/** The requests received, waiting for an answer (DM-10). */
export function getRequests(me: string, cursor?: string) {
  return listOf('/api/v1/conversations/requests', me, cursor)
}

export async function getConversation(me: string, id: string): Promise<ApiResult<Conversation>> {
  if (!idSchema.safeParse(id).success) return invalidInput('GET /api/v1/conversations/:id')
  const result = await apiRequest({
    method: 'GET',
    path: '/api/v1/conversations/:id',
    params: { id },
    schema: conversationSchema,
  })
  return result.ok ? { ok: true, data: toConversation(result.data, me) } : result
}

/** 50 at a time; the backend's newest first turns into oldest first, as drawn (DM-13). */
export async function getMessages(
  me: string,
  id: string,
  cursor?: string,
): Promise<ApiResult<MessagePage>> {
  const endpoint = 'GET /api/v1/conversations/:id/messages'
  if (!idSchema.safeParse(id).success || !validCursor(cursor)) return invalidInput(endpoint)
  const result = await apiRequest({
    method: 'GET',
    path: '/api/v1/conversations/:id/messages',
    params: { id },
    query: cursor ? { cursor } : undefined,
    schema: directMessagePageSchema,
  })
  if (!result.ok) return result
  const items = keepValidItems(result.data.items, directMessageSchema, endpoint)
  return {
    ok: true,
    data: {
      items: items.map((raw) => toMessage(raw, me)).reverse(),
      nextCursor: result.data.nextCursor,
    },
  }
}

/** The existing conversation (200) or a new one (201): a request when not followed back. */
export async function openConversation(
  me: string,
  targetUserId: string,
): Promise<ApiResult<Conversation>> {
  if (!idSchema.safeParse(targetUserId).success) return invalidInput('POST /api/v1/conversations')
  const result = await apiRequest({
    method: 'POST',
    path: '/api/v1/conversations',
    body: { userId: me, targetUserId },
    schema: conversationSchema,
  })
  return result.ok ? { ok: true, data: toConversation(result.data, me) } : result
}

/** The body is already validated by the action (messageBodySchema). */
export async function sendMessage(
  me: string,
  id: string,
  body: string,
): Promise<ApiResult<Message>> {
  if (!idSchema.safeParse(id).success)
    return invalidInput('POST /api/v1/conversations/:id/messages')
  const result = await apiRequest({
    method: 'POST',
    path: '/api/v1/conversations/:id/messages',
    params: { id },
    body: { userId: me, body },
    schema: directMessageSchema,
  })
  return result.ok ? { ok: true, data: toMessage(result.data, me) } : result
}

export async function markRead(id: string): Promise<ApiResult<null>> {
  if (!idSchema.safeParse(id).success) return invalidInput('POST /api/v1/conversations/:id/read')
  const result = await apiRequest({
    method: 'POST',
    path: '/api/v1/conversations/:id/read',
    params: { id },
    schema: noContentSchema,
  })
  return result.ok ? { ok: true, data: null } : result
}

/** Accepting follows the sender back (DM-23). */
export async function acceptRequest(me: string, id: string): Promise<ApiResult<Conversation>> {
  if (!idSchema.safeParse(id).success) return invalidInput('POST /api/v1/conversations/:id/accept')
  const result = await apiRequest({
    method: 'POST',
    path: '/api/v1/conversations/:id/accept',
    params: { id },
    body: { userId: me },
    schema: conversationSchema,
  })
  return result.ok ? { ok: true, data: toConversation(result.data, me) } : result
}

/** Silent for the sender (DM-24). */
export async function declineRequest(me: string, id: string): Promise<ApiResult<null>> {
  if (!idSchema.safeParse(id).success) return invalidInput('POST /api/v1/conversations/:id/decline')
  const result = await apiRequest({
    method: 'POST',
    path: '/api/v1/conversations/:id/decline',
    params: { id },
    body: { userId: me },
    schema: noContentSchema,
  })
  return result.ok ? { ok: true, data: null } : result
}

/** E01's block (DM-28): in either direction it stops the messages. */
export async function blockUser(me: string, targetUserId: string): Promise<ApiResult<null>> {
  if (!idSchema.safeParse(targetUserId).success) {
    return invalidInput('PUT /api/v1/users/:userId/block/:targetUserId')
  }
  const result = await apiRequest({
    method: 'PUT',
    path: '/api/v1/users/:userId/block/:targetUserId',
    params: { userId: me, targetUserId },
    schema: z.object({ blocked: z.literal(true) }),
  })
  return result.ok ? { ok: true, data: null } : result
}

/** The icon's number and whether something arrived (DM-02, DM-03). */
export async function getMessagesUnread(): Promise<ApiResult<MessagesUnread>> {
  return apiRequest({
    method: 'GET',
    path: '/api/v1/conversations/unread-count',
    schema: messagesUnreadSchema,
  })
}
