// Domain types of the direct messages (specs/direct-messages design.md § 2): only what the window
// draws. Whose each message is goes as `mine`: no sender id reaches the browser. The other's id
// does, for blocking (DM-28).

export type ConversationPerson = {
  id: string
  /** null once the account was deleted (DM-21). */
  username: string | null
  displayName: string | null
  avatarUrl: string | null
}

export type ConversationRequest = 'sent' | 'received' | null

export type LastMessage = { body: string; mine: boolean; at: string }

export type Conversation = {
  id: string
  other: ConversationPerson
  request: ConversationRequest
  lastMessage: LastMessage | null
  unread: number
  mutual: boolean
  lastAt: string | null
}

export type Message = { id: string; body: string; mine: boolean; at: string }

export type ConversationPage = { items: Conversation[]; nextCursor: string | null }

/** Oldest first, as drawn; `nextCursor` gives the older ones. */
export type MessagePage = { items: Message[]; nextCursor: string | null }

export type MessagesUnread = { conversations: number; messages: number; requests: number }
