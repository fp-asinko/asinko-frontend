'use client'

import { useEffect } from 'react'
import { addRecent, RECENT_COOKIE, RECENT_EVENT, recentCookie } from '@/lib/recent-places'

/**
 * Notes the group or asset being visited in the left column's "Recent" (specs/sidebar-sections
 * SS-02): first in this account's list, with its name and photo as they are now, and tells the
 * column to draw it again (design § 1). Only on those two pages, with a session. Draws nothing.
 */
export function RecordPlace({
  kind,
  handle,
  slug,
  name,
  avatarUrl,
  owner,
}: {
  kind: 'group' | 'asset'
  /** #macro or $BRK.B: its page is the handle without its sign. */
  handle: string
  /** The community's slug, for its identity color. */
  slug: string
  name: string
  avatarUrl: string | null
  /** The viewer's id: the list is theirs (SS-04). */
  owner: string
}) {
  useEffect(() => {
    const place = { kind, key: handle.slice(1), slug, handle, name, avatarUrl }
    const secure = location.protocol === 'https:' ? '; secure' : ''
    document.cookie = `${RECENT_COOKIE}=${addRecent(recentCookie(), owner, place)}; path=/; max-age=15552000; samesite=lax${secure}`
    window.dispatchEvent(new Event(RECENT_EVENT))
  }, [kind, handle, slug, name, avatarUrl, owner])
  return null
}
