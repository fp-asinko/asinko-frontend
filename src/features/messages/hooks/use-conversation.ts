'use client'

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react'
import {
  getMessagesState,
  refreshMessagesUnread,
  SERVER_STATE,
  subscribeMessages,
  type MessagesTarget,
} from '@/lib/messages/messages-store'
import {
  loadConversation,
  loadMessages,
  markConversationRead,
} from '../actions/conversation.action'
import { sendDirectMessage } from '../actions/send-message.action'
import type { Conversation, Message } from '../messages.types'

/** A message as drawn: the backend's, or one of ours on its way (DM-19). */
export type ConversationItem = Message & { status: 'sent' | 'sending' | 'failed'; error?: string }

export type ConversationMode =
  { kind: 'existing'; id: string } | { kind: 'new'; target: MessagesTarget }

/** Refusals that close the composer (DM-20): writing again would be refused again. */
export const CLOSING_ERRORS = new Set([
  'api.errors.REQUEST_PENDING',
  'api.errors.BLOCKED',
  'api.errors.RECIPIENT_UNAVAILABLE',
  'api.errors.NOT_FOLLOWING',
])

type Status = 'loading' | 'ready' | 'gone' | 'error'

let localIds = 0

/**
 * One conversation's state (specs/direct-messages § 4, T-08): its messages, the older ones, the new
 * ones that arrive while it is open, the ones on their way and the read marks.
 */
export function useConversation(mode: ConversationMode) {
  const [conversation, setConversation] = useState<Conversation | null>(null)
  const [items, setItems] = useState<ConversationItem[]>([])
  const [older, setOlder] = useState<string | null>(null)
  const [olderState, setOlderState] = useState<'idle' | 'loading' | 'error'>('idle')
  const [status, setStatus] = useState<Status>(mode.kind === 'new' ? 'ready' : 'loading')
  const [closedBy, setClosedBy] = useState<string | null>(null)
  const [attempt, setAttempt] = useState(0)
  const { open, unread } = useSyncExternalStore(
    subscribeMessages,
    getMessagesState,
    () => SERVER_STATE,
  )
  const id = conversation?.id ?? (mode.kind === 'existing' ? mode.id : null)
  const idRef = useRef(id)
  useEffect(() => {
    idRef.current = id
  }, [id])

  const markRead = useCallback(async (conversationId: string) => {
    const result = await markConversationRead(conversationId)
    if (result.ok) void refreshMessagesUnread(true)
  }, [])

  // Opening it (DM-12, DM-13, DM-14).
  const existingId = mode.kind === 'existing' ? mode.id : null
  useEffect(() => {
    if (!existingId) return
    let current = true
    void loadConversation(existingId).then((result) => {
      if (!current) return
      if (!result.ok) {
        setStatus(result.error === 'api.errors.NOT_FOUND' ? 'gone' : 'error')
        return
      }
      setConversation(result.data.conversation)
      setItems(result.data.page.items.map((each) => ({ ...each, status: 'sent' as const })))
      setOlder(result.data.page.nextCursor)
      setStatus('ready')
      if (result.data.conversation.unread > 0) void markRead(existingId)
    })
    return () => {
      current = false
    }
  }, [existingId, attempt, markRead])

  // What arrived while it is open (DM-15): the store says the unread messages went up.
  const arrivals = unread?.messages ?? 0
  const seen = useRef(arrivals)
  useEffect(() => {
    const before = seen.current
    seen.current = arrivals
    const conversationId = idRef.current
    if (!open || !conversationId || status !== 'ready' || arrivals <= before) return
    void loadMessages({ id: conversationId }).then((result) => {
      if (!result.ok || idRef.current !== conversationId) return
      setItems((current) => {
        const known = new Set(current.map((each) => each.id))
        const fresh = result.data.items.filter((each) => !known.has(each.id))
        if (fresh.length === 0) return current
        const sent = current.filter((each) => each.status === 'sent')
        const waiting = current.filter((each) => each.status !== 'sent')
        return [...sent, ...fresh.map((each) => ({ ...each, status: 'sent' as const })), ...waiting]
      })
      // Read while it is open and in sight (DM-14).
      if (!document.hidden) void markRead(conversationId)
    })
  }, [arrivals, open, status, markRead])

  const loadOlder = useCallback(async () => {
    const conversationId = idRef.current
    if (!older || !conversationId || olderState === 'loading') return
    setOlderState('loading')
    const result = await loadMessages({ id: conversationId, cursor: older })
    if (!result.ok) {
      setOlderState('error')
      return
    }
    setItems((current) => {
      const known = new Set(current.map((each) => each.id))
      const earlier = result.data.items.filter((each) => !known.has(each.id))
      return [...earlier.map((each) => ({ ...each, status: 'sent' as const })), ...current]
    })
    setOlder(result.data.nextCursor)
    setOlderState('idle')
  }, [older, olderState])

  const deliver = useCallback(
    async (localId: string, body: string) => {
      const conversationId = idRef.current
      const result = await sendDirectMessage(
        conversationId
          ? { conversationId, body }
          : { targetUserId: mode.kind === 'new' ? mode.target.userId : '', body },
      )
      if (!result.ok) {
        if (CLOSING_ERRORS.has(result.error)) setClosedBy(result.error)
        setItems((current) =>
          current.map((each) =>
            each.id === localId ? { ...each, status: 'failed', error: result.error } : each,
          ),
        )
        return
      }
      if (result.data.conversation) setConversation(result.data.conversation)
      setItems((current) =>
        current.map((each) =>
          each.id === localId ? { ...result.data.message, status: 'sent' } : each,
        ),
      )
    },
    [mode],
  )

  /** Shown at once, marked until the backend confirms it (DM-19). */
  const send = useCallback(
    (body: string) => {
      const localId = `local-${++localIds}`
      setItems((current) => [
        ...current,
        { id: localId, body, mine: true, at: new Date().toISOString(), status: 'sending' },
      ])
      void deliver(localId, body)
    },
    [deliver],
  )

  const retry = useCallback(
    (localId: string) => {
      const item = items.find((each) => each.id === localId)
      if (!item) return
      setItems((current) =>
        current.map((each) =>
          each.id === localId ? { ...each, status: 'sending', error: undefined } : each,
        ),
      )
      void deliver(localId, item.body)
    },
    [items, deliver],
  )

  return {
    conversation,
    setConversation,
    items,
    status,
    closedBy,
    hasOlder: older !== null,
    olderState,
    loadOlder,
    send,
    retry,
    reload: () => {
      setStatus('loading')
      setAttempt((n) => n + 1)
    },
  }
}
