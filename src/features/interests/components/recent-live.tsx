'use client'

import { useEffect, useState, type ComponentType, type ReactNode } from 'react'
import { RECENT_EVENT } from '@/lib/recent-event'

type Live = ComponentType<{ owner: string; id: string }>

/**
 * Keeps "Recent" up to date while browsing (specs/sidebar-sections SS-03): the column lives in the
 * layout, which Next does not draw again on a navigation. Until a visit is noted it shows what the
 * server drew (`children`); then it loads the list once and draws it from the cookie on every
 * visit. Light on every route: the list comes later (SS-13).
 */
export function RecentLive({
  owner,
  id,
  children,
}: {
  owner: string
  /** The list's id, for its "more". */
  id: string
  children: ReactNode
}) {
  const [live, setLive] = useState<{ List: Live; visit: number } | null>(null)

  useEffect(() => {
    function noted() {
      void import('./recent-list-live').then(({ RecentListLive }) =>
        setLive((before) => ({ List: RecentListLive, visit: (before?.visit ?? 0) + 1 })),
      )
    }
    window.addEventListener(RECENT_EVENT, noted)
    return () => window.removeEventListener(RECENT_EVENT, noted)
  }, [])

  if (!live) return children
  // A new key per visit: read the cookie again.
  return <live.List key={live.visit} owner={owner} id={id} />
}
