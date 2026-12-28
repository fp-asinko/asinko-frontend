import { communityPath } from '@/lib/communities/paths'
import { allowedImageUrl } from '@/lib/images'

/**
 * "Recent" in the left column (specs/sidebar-sections SS-01 to SS-05): the groups and assets whose
 * pages were opened, the last first, kept in a cookie the browser writes and the server reads.
 * Checked by hand, not with zod: the browser reads it too, and zod weighs ~90 KB there (seo.md).
 * Input from the person: what does not look right is dropped, and the link is built here, never
 * read from the cookie.
 */
export const RECENT_COOKIE = 'asinko-recent'
export { RECENT_EVENT } from '@/lib/recent-event'
export const RECENT_MAX = 5

export type RecentPlace = {
  kind: 'group' | 'asset'
  /** A group's slug or an asset's symbol: its page. */
  key: string
  /** The community's slug: its identity color. */
  slug: string
  /** #macro or $BTC. */
  handle: string
  name: string
  avatarUrl: string | null
}

const KEY = /^[A-Za-z0-9][A-Za-z0-9._/-]{0,39}$/
const SLUG = /^[a-z0-9-]{1,64}$/

function text(value: unknown, max: number): value is string {
  return typeof value === 'string' && value.length > 0 && value.length <= max
}

function avatar(value: unknown): value is string | null {
  return value === null || text(value, 300)
}

function place(value: unknown): value is RecentPlace {
  const item = value as Partial<RecentPlace> | null
  return (
    typeof item === 'object' &&
    item !== null &&
    (item.kind === 'group' || item.kind === 'asset') &&
    typeof item.key === 'string' &&
    KEY.test(item.key) &&
    typeof item.slug === 'string' &&
    SLUG.test(item.slug) &&
    text(item.handle, 64) &&
    text(item.name, 100) &&
    avatar(item.avatarUrl)
  )
}

/** The places in the cookie's value, if they are this account's (SS-04); else none. */
export function readRecent(raw: string | undefined, owner: string): RecentPlace[] {
  if (!raw) return []
  try {
    const value = JSON.parse(decodeURIComponent(raw)) as { owner?: unknown; items?: unknown }
    if (value.owner !== owner || !Array.isArray(value.items)) return []
    // A photo from a host the site does not show is dropped, not the place (next/image would
    // break the page, src/lib/images.ts).
    return value.items
      .filter(place)
      .slice(0, RECENT_MAX)
      .map((item) => ({ ...item, avatarUrl: allowedImageUrl(item.avatarUrl) }))
  } catch {
    return []
  }
}

/** The cookie's value with `visited` first (moved up if it was there), at most RECENT_MAX. */
export function addRecent(raw: string | undefined, owner: string, visited: RecentPlace): string {
  const others = readRecent(raw, owner).filter(
    (item) => item.kind !== visited.kind || item.key !== visited.key,
  )
  const items = [visited, ...others].slice(0, RECENT_MAX)
  return encodeURIComponent(JSON.stringify({ owner, items }))
}

/** Its page, built from what it is: a changed cookie cannot send anywhere else. */
export function recentPath(item: RecentPlace): string {
  return communityPath(item.kind, item.key)
}

/** The cookie's value as this browser has it. */
export function recentCookie(): string | undefined {
  return document.cookie
    .split('; ')
    .find((pair) => pair.startsWith(`${RECENT_COOKIE}=`))
    ?.slice(RECENT_COOKIE.length + 1)
}
