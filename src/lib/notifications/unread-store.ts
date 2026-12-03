/**
 * What the browser knows about unread notifications (specs/notifications-center § 3, § 4): the
 * bells' number and the ones opened in this visit. Outside React: both bells and the page share it,
 * with a single request between them.
 */

/** At most one request a minute (Q3). */
const EVERY_MS = 60_000

/** null until a bell brings the server's. */
let count: number | null = null
/** The last number the server drew on the bells. */
let drawn: number | null = null
let askedAt = 0
const listeners = new Set<() => void>()
const opened = new Set<string>()

export function setUnread(next: number) {
  count = Math.max(0, next)
  for (const listener of listeners) listener()
}

/**
 * The number the server drew, from each bell as it hydrates. The rows can hydrate before: what the
 * person already opened or marked there is not in it, and must not be undone.
 */
export function seedUnread(initial: number) {
  if (initial === drawn) return
  const first = drawn === null
  drawn = initial
  askedAt = Date.now()
  if (!first) setUnread(initial)
  else if (count === null) setUnread(initial - opened.size)
}

export function subscribeUnread(listener: () => void) {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
    // No bells: the person logged out. Nothing stays for the next account.
    if (listeners.size === 0) {
      count = null
      drawn = null
      opened.clear()
    }
  }
}

export const getUnread = () => count

/** Asks again, if it has been a while. A failure keeps the number there was. */
export async function refreshUnread() {
  if (Date.now() - askedAt < EVERY_MS) return
  askedAt = Date.now()
  try {
    const response = await fetch('/api/notifications/unread')
    const next = response.ok ? ((await response.json()) as { count: number }).count : null
    if (next !== null && listeners.size > 0) setUnread(next)
  } catch {
    // Offline: the next one.
  }
}

/**
 * A notification opened (or not, when saving it failed): the number follows, and a page the router
 * kept no longer draws it unread when going back to it.
 */
export function setOpened(id: string, isOpened: boolean) {
  if (opened.has(id) === isOpened) return
  if (isOpened) opened.add(id)
  else opened.delete(id)
  if (count !== null) setUnread(count + (isOpened ? -1 : 1))
}

export const wasOpened = (id: string) => opened.has(id)
