'use client'

import { useRef, useState } from 'react'
import { flushSync } from 'react-dom'

/** --ease-out (globals.css): the Web Animations API does not read CSS variables. */
const EASE_OUT = 'cubic-bezier(0.23, 1, 0.32, 1)'

/** Its items that do not show now (hidden by the list's CSS). */
const hiddenItems = (list: HTMLElement) =>
  [...list.children].filter(
    (item): item is HTMLElement => item instanceof HTMLElement && item.offsetHeight === 0,
  )

/**
 * "more" under a list that shows what fits (specs/sidebar-more): it shows them all, then "less"
 * shows again what fits. The list stays as it is: the section reads `data-more="open"` by CSS
 * (`group-has-data-[more=open]/section:`). Whether it shows at all (only while some item is left
 * out, SM-01) is its container's CSS, from the items `ColumnFit` marks (specs/sidebar-priority
 * design § 5). A disclosure, named by what it says and the section it belongs to.
 * Opening and closing animate the list's height, and the items that come or go fade (SM-06):
 * 200ms to open, 150 to close, none with reduced motion.
 */
export function MoreToggle({
  controls,
  section,
  more,
  less,
}: {
  /** The list's id. */
  controls: string
  /** The section's name, for who cannot see where it is ("more: Groups"). */
  section: string
  more: string
  less: string
}) {
  const [open, setOpen] = useState(false)
  const running = useRef<Animation[]>([])

  function toggle() {
    const list = document.getElementById(controls)
    const still =
      !list ||
      typeof list.animate !== 'function' ||
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (still) {
      setOpen(!open)
      return
    }
    // A tap while it moves starts from where it is.
    const from = list.getBoundingClientRect().height
    for (const animation of running.current) animation.cancel()
    const hiddenBefore = hiddenItems(list)
    flushSync(() => setOpen(!open))
    const to = list.getBoundingClientRect().height
    const duration = open ? 150 : 200
    const timing = { duration, easing: EASE_OUT }

    // Opening: what was hidden comes in. Closing: what is now hidden stays drawn while it fades.
    const fading = open ? hiddenItems(list).filter((item) => !hiddenBefore.includes(item)) : []
    const arriving = open ? [] : hiddenBefore.filter((item) => item.offsetHeight > 0)
    for (const item of fading) item.style.display = 'flex'

    const height = list.animate(
      [
        { height: `${from}px`, overflow: 'hidden' },
        { height: `${to}px`, overflow: 'hidden' },
      ],
      timing,
    )
    const fades = [
      ...arriving.map((item) => item.animate([{ opacity: 0 }, { opacity: 1 }], timing)),
      ...fading.map((item) => item.animate([{ opacity: 1 }, { opacity: 0 }], timing)),
    ]
    running.current = [height, ...fades]
    const done = () => {
      for (const item of fading) item.style.removeProperty('display')
    }
    height.addEventListener('finish', done)
    height.addEventListener('cancel', done)
  }

  return (
    <button
      type="button"
      data-more={open ? 'open' : 'closed'}
      aria-expanded={open}
      aria-controls={controls}
      // What it says first, then its section (WCAG 2.5.3): "more: Groups".
      aria-label={`${open ? less : more}: ${section}`}
      onClick={toggle}
      className="h-6 tap rounded-sm px-1.5 text-[0.625rem] font-medium text-muted-foreground outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50"
    >
      {open ? less : more}
    </button>
  )
}
