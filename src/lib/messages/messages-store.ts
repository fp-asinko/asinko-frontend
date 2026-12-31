/**
 * What the browser knows about the direct messages (specs/direct-messages § 3, § 4), outside React:
 * the icon's number, whether the window is open, and the opener (DM-27). In lib/ because two
 * features use it: the window (messages) and the profile's Message (communities).
 */

/** DM-03: every 5 s with the window open, every 60 s with it closed. */
export const OPEN_EVERY_MS = 5_000
export const CLOSED_EVERY_MS = 60_000

export type MessagesUnread = { count: number; messages: number; requests: number }

/** Who to write to, from a profile: their conversation, or a new one. */
export type MessagesTarget = {
  userId: string
  username: string
  displayName: string | null
  avatarUrl: string | null
}

type State = {
  unread: MessagesUnread | null
  open: boolean
  /** Opened toward someone; the window takes it and clears it. */
  target: MessagesTarget | null
  /** The window was asked to open: it loads on the first one. */
  requested: boolean
}

/**
 * Who was blocked from the window in this visit (specs/message-compose DNM-2): "New message" leaves
 * them out even before the backend shows it. In memory only: a reload forgets it.
 */
const blocked = new Set<string>()

export function rememberBlocked(userId: string) {
  blocked.add(userId)
}

export function isBlockedHere(userId: string): boolean {
  return blocked.has(userId)
}

let state: State = { unread: null, open: false, target: null, requested: false }
const listeners = new Set<() => void>()
let timer: ReturnType<typeof setTimeout> | null = null
let askedAt = 0
let pollers = 0
/** What had the focus when the window opened: it goes back there on closing (DM-06). */
let opener: HTMLElement | null = null

function set(patch: Partial<State>) {
  state = { ...state, ...patch }
  for (const listener of listeners) listener()
}

export function subscribeMessages(listener: () => void) {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

export const getMessagesState = () => state

/** The empty one, for the server and the first render. */
export const SERVER_STATE: State = { unread: null, open: false, target: null, requested: false }

export function openMessages(target: MessagesTarget | null = null) {
  if (!state.open)
    opener = document.activeElement instanceof HTMLElement ? document.activeElement : null
  set({ open: true, requested: true, target })
  void refreshMessagesUnread()
  schedule()
}

export function closeMessages() {
  set({ open: false, target: null })
  schedule()
  const back = opener
  opener = null
  if (back?.isConnected) back.focus()
}

/** The window took its target. */
export function takeTarget(): MessagesTarget | null {
  const { target } = state
  if (target) state = { ...state, target: null }
  return target
}

/** What a read or a send changed, without waiting for the next request. */
export function setMessagesUnread(unread: MessagesUnread) {
  set({
    unread: {
      count: Math.max(0, unread.count),
      messages: Math.max(0, unread.messages),
      requests: Math.max(0, unread.requests),
    },
  })
}

/** Asks now, unless it asked in the last 5 s. A failure keeps what there was. */
export async function refreshMessagesUnread(force = false) {
  if (!force && Date.now() - askedAt < OPEN_EVERY_MS) return
  askedAt = Date.now()
  try {
    const response = await fetch('/api/messages/unread')
    if (!response.ok) return
    const next = (await response.json()) as MessagesUnread
    if (pollers > 0) setMessagesUnread(next)
  } catch {
    // Offline: the next one.
  }
}

function schedule() {
  if (timer) clearTimeout(timer)
  timer = null
  if (pollers === 0) return
  timer = setTimeout(
    () => {
      // A hidden tab never asks (DM-03): coming back does.
      if (!document.hidden) void refreshMessagesUnread(true)
      schedule()
    },
    state.open ? OPEN_EVERY_MS : CLOSED_EVERY_MS,
  )
}

function onVisible() {
  if (!document.hidden) void refreshMessagesUnread()
}

/**
 * Each launcher (the top bar has two, one per size) starts the polling; the last one to go stops it
 * and forgets everything: the person logged out.
 */
export function startMessagesPolling(): () => void {
  pollers += 1
  if (pollers === 1) {
    document.addEventListener('visibilitychange', onVisible)
    void refreshMessagesUnread(true)
    schedule()
  }
  return () => {
    pollers -= 1
    if (pollers > 0) return
    document.removeEventListener('visibilitychange', onVisible)
    if (timer) clearTimeout(timer)
    timer = null
    state = { unread: null, open: false, target: null, requested: false }
    blocked.clear()
  }
}
