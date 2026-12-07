'use client'

import { ArrowLeftIcon } from 'lucide-react'
import { useTranslations } from 'next-intl'
import type { RefObject } from 'react'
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
  const t = useTranslations('search')
  const close = () => {
    onOpenChange(false)
    returnFocusTo.current?.focus()
  }
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={t('label')}
      className="fixed inset-0 z-50 flex animate-fade-in flex-col bg-background px-2 pt-[calc(0.5rem+env(safe-area-inset-top))] pb-[env(safe-area-inset-bottom)]"
    >
      <SearchPanel
        initialText={initialText}
        onDone={() => onOpenChange(false)}
        onEscape={close}
        className="flex-1"
        listClassName="flex-1"
        leading={
          <button
            type="button"
            aria-label={t('back')}
            onClick={close}
            className="inline-flex size-11 shrink-0 tap items-center justify-center rounded-full text-foreground outline-none hover:bg-surface focus-visible:ring-3 focus-visible:ring-ring/50 [&_svg]:size-5"
          >
            <ArrowLeftIcon aria-hidden />
          </button>
        }
      />
    </div>
  )
}
