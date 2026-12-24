'use client'

import { useEffect, useState } from 'react'

export type ScrollEdges = { top: boolean; bottom: boolean }

/**
 * Whether a scrolling box has content hidden above it (`top`) or below it (`bottom`), for the line
 * under a window's header and over its footer (specs/edit-windows-light EL-07). Read on scroll and
 * whenever the box or what it holds changes size (a link or a rule added makes the form grow).
 * The first item goes on the box as its ref: a callback, because a window draws its content after
 * it mounts.
 */
export function useScrollEdges(): [(box: HTMLElement | null) => void, ScrollEdges] {
  const [box, setBox] = useState<HTMLElement | null>(null)
  const [edges, setEdges] = useState<ScrollEdges>({ top: false, bottom: false })

  useEffect(() => {
    if (!box) return
    const read = () => {
      const top = box.scrollTop > 0
      const bottom = box.scrollTop + box.clientHeight < box.scrollHeight - 1
      setEdges((current) =>
        current.top === top && current.bottom === bottom ? current : { top, bottom },
      )
    }
    read()
    box.addEventListener('scroll', read, { passive: true })
    // The box and each child: a child growing changes what is below without resizing the box.
    const sizes = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(read)
    const watch = () => {
      if (!sizes) return
      sizes.disconnect()
      sizes.observe(box)
      for (const child of box.children) sizes.observe(child)
    }
    watch()
    const children =
      typeof MutationObserver === 'undefined'
        ? null
        : new MutationObserver(() => {
            watch()
            read()
          })
    children?.observe(box, { childList: true, subtree: true, attributes: true })
    return () => {
      box.removeEventListener('scroll', read)
      sizes?.disconnect()
      children?.disconnect()
    }
  }, [box])

  return [setBox, edges]
}
