'use client'

import { readRecent, recentCookie } from '@/lib/recent-places'
import { RecentList } from './recent-list'

/** "Recent" as the cookie says now (specs/sidebar-sections SS-03): loaded on the first visit noted. */
export function RecentListLive({ owner, id }: { owner: string; id: string }) {
  return <RecentList id={id} items={readRecent(recentCookie(), owner)} />
}
