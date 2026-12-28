'use client'

import { useState } from 'react'

/**
 * "more" under a list that shows what fits (specs/sidebar-more): it shows them all, then "less"
 * shows again what fits. The list stays as it is: the section reads `data-more="open"` by CSS
 * (`group-has-data-[more=open]/section:`). Whether it shows at all (only while some item is left
 * out, SM-01) is its container's CSS, from the items `ColumnFit` marks (specs/sidebar-priority
 * design § 5). A disclosure, named by what it says and the section it belongs to.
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

  return (
    <button
      type="button"
      data-more={open ? 'open' : 'closed'}
      aria-expanded={open}
      aria-controls={controls}
      // What it says first, then its section (WCAG 2.5.3): "more: Groups".
      aria-label={`${open ? less : more}: ${section}`}
      onClick={() => setOpen(!open)}
      className="h-6 tap rounded-sm px-1.5 text-[0.625rem] font-medium text-muted-foreground outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50"
    >
      {open ? less : more}
    </button>
  )
}
