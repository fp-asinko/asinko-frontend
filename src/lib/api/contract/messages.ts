import { z } from 'zod'

// Direct messages (E07 § /conversations, implemented by the backend 2026-12-02, MVP-383).

export const directMessageSchema = z.object({
  id: z.uuid(),
  conversationId: z.uuid(),
  senderId: z.uuid(),
  body: z.string(),
  createdAt: z.iso.datetime(),
})

export const conversationSchema = z.object({
  id: z.uuid(),
  otherUser: z.object({
    id: z.uuid(),
    username: z.string(),
    displayName: z.string().nullable(),
    avatarUrl: z.string().nullable(),
    deleted: z.boolean(),
  }),
  /** A message request: the session sent it, received it, or neither (DC-08). */
  requestState: z.enum(['SENT', 'RECEIVED']).nullable(),
  lastMessage: directMessageSchema.nullable(),
  unreadCount: z.number().int().min(0),
  isMutualFollow: z.boolean(),
  lastMessageAt: z.iso.datetime().nullable(),
  createdAt: z.iso.datetime(),
})

/** The inbox and the requests: items checked one by one (keepValidItems), 20 a page. */
export const conversationPageSchema = z.object({
  items: z.array(z.unknown()),
  nextCursor: z.string().nullable(),
})

/** A conversation's messages, newest first, 50 a page. */
export const directMessagePageSchema = z.object({
  items: z.array(z.unknown()),
  nextCursor: z.string().nullable(),
})

export const messagesUnreadSchema = z.object({
  conversations: z.number().int().min(0),
  messages: z.number().int().min(0),
  requests: z.number().int().min(0),
})

export type RawConversation = z.infer<typeof conversationSchema>
export type RawDirectMessage = z.infer<typeof directMessageSchema>
