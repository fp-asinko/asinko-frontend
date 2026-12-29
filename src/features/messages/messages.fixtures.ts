import type { Conversation, Message } from './messages.types'

// Domain fixtures for the window's tests (testing.md: mocked at the edge, with the contract's shape).

export const FEDERICO_ID = '00000000-0000-4000-8000-000000000001'
export const CONVERSATION_ID = '00000000-0000-4000-8000-0000000000c1'

export function conversation(over: Partial<Conversation> = {}): Conversation {
  return {
    id: CONVERSATION_ID,
    other: { id: FEDERICO_ID, username: 'federico', displayName: 'Federico', avatarUrl: null },
    request: null,
    lastMessage: { body: 'It broke the range', mine: false, at: '2026-12-29T10:00:00.000Z' },
    unread: 0,
    mutual: true,
    lastAt: '2026-12-29T10:00:00.000Z',
    ...over,
  }
}

export function message(n: number, over: Partial<Message> = {}): Message {
  return {
    id: `m${n}`,
    body: `Message ${n}`,
    mine: n % 2 === 0,
    at: `2026-12-29T10:${String(n).padStart(2, '0')}:00.000Z`,
    ...over,
  }
}
