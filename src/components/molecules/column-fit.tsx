'use client'

import { useEffect, useRef } from 'react'

/**
 * Shares the height of the size container it sits in among its lists, groups first
 * (specs/sidebar-priority SP-03): `watchColumn` does it, loaded after the page so it weighs nothing
 * on the first load (seo.md: the page looks right without it, with the CSS steps of
 * specs/sidebar-fill). Draws nothing.
 */
export function ColumnFit() {
  const ref = useRef<HTMLSpanElement>(null)

  useEffect(() => {
    const column = ref.current?.parentElement
    if (!column || typeof ResizeObserver === 'undefined') return
    let stop: (() => void) | undefined
    let gone = false
    void import('./watch-column').then(({ watchColumn }) => {
      if (!gone) stop = watchColumn(column)
    })
    return () => {
      gone = true
      stop?.()
    }
  }, [])

  return <span ref={ref} hidden />
}
