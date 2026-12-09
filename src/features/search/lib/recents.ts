/**
 * Recent searches (specs/search SR-14 to SR-16): what was searched and what was opened from the
 * preview, newest first, only in this browser. Read back by hand, without zod (zod weighs about
 * 90 KB in the browser, seo.md): whatever does not look right is dropped.
 */

export type RecentKind = 'query' | 'asset' | 'group' | 'user'

export type Recent = {
  kind: RecentKind
  /** What the row says: the text searched, `$BTC`, `#defi` or `@maria`. */
  label: string
  /** Where it goes: an internal path without the locale. A query's is computed from its label. */
  href?: string
  avatarUrl?: string | null
  /** The identity color of an avatar without an image (design-system.md § Color de las tarjetas). */
  colorKey?: string
}

export const RECENTS_KEY = 'asinko:recent-searches'
/** Whose they are: the account's username, or GUEST_OWNER (2026-12-09). */
export const RECENTS_OWNER_KEY = 'asinko:recent-searches-owner'
export const GUEST_OWNER = 'guest'
export const MAX_RECENTS = 8

const KINDS: readonly string[] = ['query', 'asset', 'group', 'user']
const MAX_TEXT = 200

const isText = (value: unknown): value is string =>
  typeof value === 'string' && value.length > 0 && value.length <= MAX_TEXT

/** Only an internal path (security.md § 5): starting with / and never with // or /\. */
export const isInternalPath = (value: unknown): value is string =>
  isText(value) && value.startsWith('/') && !value.startsWith('//') && !value.startsWith('/\\')

/** An image from our own site or https: a stored value never becomes a javascript: or data: URL. */
const isImage = (value: unknown) =>
  value === undefined || value === null || (isText(value) && /^(https:\/\/|\/(?!\/))/.test(value))

export function isRecent(value: unknown): value is Recent {
  if (typeof value !== 'object' || value === null) return false
  const each = value as Record<string, unknown>
  if (typeof each.kind !== 'string' || !KINDS.includes(each.kind)) return false
  if (!isText(each.label)) return false
  if (each.kind === 'query' ? each.href !== undefined : !isInternalPath(each.href)) return false
  if (!isImage(each.avatarUrl)) return false
  return each.colorKey === undefined || isText(each.colorKey)
}

/** The same search or entity: one row, the newest. */
const sameAs = (a: Recent, b: Recent) =>
  a.kind === b.kind && a.label.toLowerCase() === b.label.toLowerCase()

/** localStorage, or null where the browser does not allow it (private mode, blocked data). */
function storage(): Storage | null {
  try {
    return window.localStorage
  } catch {
    return null
  }
}

export function readRecents(): Recent[] {
  try {
    const raw = storage()?.getItem(RECENTS_KEY)
    const parsed: unknown = raw ? JSON.parse(raw) : []
    if (!Array.isArray(parsed)) return []
    const valid: Recent[] = []
    for (const item of parsed) {
      if (isRecent(item) && !valid.some((each) => sameAs(each, item))) valid.push(item)
    }
    return valid.slice(0, MAX_RECENTS)
  } catch {
    return []
  }
}

function write(recents: Recent[]): Recent[] {
  try {
    if (recents.length) storage()?.setItem(RECENTS_KEY, JSON.stringify(recents))
    else storage()?.removeItem(RECENTS_KEY)
  } catch {
    // Nothing stored: the search works the same, without recents (SR-16).
  }
  return recents
}

/**
 * Makes the recents this viewer's before reading them, as "Recently viewed" (RV-10): on a shared
 * computer, after logging out or into another account, nobody sees what the last one searched.
 * A list kept before it had an owner is adopted: it was already this browser's.
 */
export function claimRecents(owner: string) {
  try {
    const store = storage()
    const before = store?.getItem(RECENTS_OWNER_KEY)
    if (!store || before === owner) return
    store.setItem(RECENTS_OWNER_KEY, owner)
    if (before !== null) store.removeItem(RECENTS_KEY)
  } catch {
    // Nothing stored: nothing to hide either.
  }
}

/** Puts it first, without repeats, up to eight. Returns the new list. */
export function saveRecent(recent: Recent): Recent[] {
  if (!isRecent(recent)) return readRecents()
  const rest = readRecents().filter((each) => !sameAs(each, recent))
  return write([recent, ...rest].slice(0, MAX_RECENTS))
}

export function removeRecent(recent: Recent): Recent[] {
  return write(readRecents().filter((each) => !sameAs(each, recent)))
}

export function clearRecents(): Recent[] {
  return write([])
}
