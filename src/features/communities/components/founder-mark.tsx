'use client'

import { useState } from 'react'
import { HintBubble } from '@/components/molecules/hover-hint'

/**
 * The founder's dot next to a profile's name (specs/founder-badge): the logo's blue, and the
 * sentence in the help bubble, in italics. Hover and keyboard focus open it with CSS, as every
 * help bubble; a tap opens and closes it (FB-07), as a touch screen has neither. Assistive tech
 * reads the sentence as the button's name, without opening anything (FB-08).
 */
export function FounderMark({ label }: { label: string }) {
  const [open, setOpen] = useState(false)

  return (
    // On a phone the bubble lines up with the start of the name's row, which the header positions:
    // from the dot, a long name would push it off a 360px screen (FB-10). From sm, from the dot.
    <span className="group/hint sm:relative" data-open={open || undefined}>
      <button
        type="button"
        aria-label={label}
        onClick={() => setOpen((was) => !was)}
        onBlur={() => setOpen(false)}
        onKeyDown={(event) => {
          if (event.key === 'Escape') setOpen(false)
        }}
        // The logo's dot (AsinkoLogo), in the name's own measure and sitting on the baseline: an
        // empty inline-block rests its bottom on it. A bit bigger and further than the logo's
        // proportions give (0.24em and 0.1em), as the PO asked (2026-12-23). The 24px to touch (WCAG 2.5.8, FB-09) are an invisible ::after around it,
        // so the dot does not move the line.
        className="relative ml-[0.16em] inline-block size-[0.3em] rounded-full bg-brand-dot align-baseline outline-none after:absolute after:top-1/2 after:left-1/2 after:size-6 after:-translate-1/2 after:content-[''] focus-visible:ring-[3px] focus-visible:ring-ring/50"
      />
      <HintBubble
        label={label}
        align="start"
        className="w-max max-w-[calc(100vw-2rem)] whitespace-normal italic group-data-[open]/hint:opacity-100 sm:max-w-80"
      />
    </span>
  )
}
