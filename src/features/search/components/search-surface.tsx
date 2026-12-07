'use client'

import type { RefObject } from 'react'
import { SearchDialog } from './search-dialog'
import { SearchPanel } from './search-panel'

type SurfaceProps = {
  mode: 'panel' | 'dialog'
  open: boolean
  initialText: string
  onOpenChange: (open: boolean) => void
  returnFocusTo: RefObject<HTMLElement | null>
}

/**
 * What the launcher loads on first use (specs/search design § 4), one module for both: the bar's
 * panel, over the pill with the list below it as Reddit's, or the phone's full screen (SR-05).
 */
export function SearchSurface({ open, ...props }: SurfaceProps) {
  if (!open) return null
  return props.mode === 'panel' ? <BarPanel {...props} /> : <FullScreen {...props} />
}

function BarPanel({ initialText, onOpenChange, returnFocusTo }: Omit<SurfaceProps, 'open'>) {
  const close = (refocus: boolean) => {
    onOpenChange(false)
    if (refocus) returnFocusTo.current?.focus()
  }
  return (
    <div
      // Its own layer over the bar: the pill's place, the list right under the field (SR-01).
      className="absolute inset-x-0 top-0 z-50 animate-fade-in rounded-[1.25rem] border bg-background"
      onBlur={(event) => {
        // Focus out of the panel (a click outside, Tab past it): it closes (SR-04).
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) close(false)
      }}
    >
      <SearchPanel
        initialText={initialText}
        onDone={() => close(false)}
        onEscape={() => close(true)}
        listClassName="max-h-[min(70dvh,32rem)]"
      />
    </div>
  )
}

function FullScreen({ initialText, onOpenChange, returnFocusTo }: Omit<SurfaceProps, 'open'>) {
  return (
    <SearchDialog
      initialText={initialText}
      onClose={() => {
        onOpenChange(false)
        // Unmounted at once: the focus goes back to the magnifier by hand (SR-05).
        returnFocusTo.current?.focus()
      }}
      returnFocusTo={returnFocusTo}
    />
  )
}
