import type { RawConversation, RawDirectMessage } from '@/lib/api/contract'
import { allowedImageUrl } from '@/lib/images'
import type { Conversation, Message } from '../messages.types'

const REQUEST = { SENT: 'sent', RECEIVED: 'received' } as const

/** `me` is the session's id: whose each message is never leaves the server as an id. */
export function toMessage(raw: RawDirectMessage, me: string): Message {
  return { id: raw.id, body: raw.body, mine: raw.senderId === me, at: raw.createdAt }
}

export function toConversation(raw: RawConversation, me: string): Conversation {
  const deleted = raw.otherUser.deleted
  return {
    id: raw.id,
    other: {
      id: raw.otherUser.id,
      username: deleted ? null : raw.otherUser.username,
      displayName: deleted ? null : raw.otherUser.displayName,
      avatarUrl: deleted ? null : allowedImageUrl(raw.otherUser.avatarUrl),
    },
    request: raw.requestState ? REQUEST[raw.requestState] : null,
    lastMessage: raw.lastMessage
      ? {
          body: raw.lastMessage.body,
          mine: raw.lastMessage.senderId === me,
          at: raw.lastMessage.createdAt,
        }
      : null,
    unread: raw.unreadCount,
    mutual: raw.isMutualFollow,
    lastAt: raw.lastMessageAt,
  }
}
