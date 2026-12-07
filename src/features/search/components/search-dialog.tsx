'use client'

import { ArrowLeftIcon } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { useEffect, useEffectEvent, useRef, type RefObject } from 'react'
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog'
import { SearchPanel } from './search-panel'

/**
 * The phone's search (specs/search SR-05), as Reddit's and X's: a full screen with "Back" and the
 * field on top, the panel's content below. It takes a history entry of its own (the native
 * History API, which Next's router follows), so the system's Back closes it instead of leaving
 * the page; a row replaces that entry. The focus goes back to the magnifier that opened it.
 */
export function SearchDialog({
  initialText,
  onClose,
  returnFocusTo,
}: {
  initialText: string
  onClose: () => void
  returnFocusTo: RefObject<HTMLElement | null>
}) {
  const t = useTranslations('search')
  // Whether our entry is still the current one: Back (or the arrow) takes it out.
  const pushed = useRef(false)

  const closed = useEffectEvent(() => {
    pushed.current = false
    onClose()
  })

  useEffect(() => {
    // Once: the ref survives React's double effects in development.
    if (!pushed.current) {
      window.history.pushState(null, '', window.location.href)
      pushed.current = true
    }
    const onPop = () => closed()
    window.addEventListener('popstate', onPop)
    return () => window.removeEventListener('popstate', onPop)
  }, [])

  /** The arrow, Esc: back over our entry, which closes it (popstate). */
  const back = () => {
    if (pushed.current) window.history.back()
    else onClose()
  }

  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open) back()
      }}
    >
      <DialogContent
        showCloseButton={false}
        finalFocus={returnFocusTo}
        // The whole screen, its safe areas, sliding in without scale (design § 6).
        className="inset-0 top-0 left-0 flex h-dvh max-h-none w-full max-w-none translate-x-0 translate-y-0 flex-col gap-0 rounded-none bg-background p-0 px-2 pt-[calc(0.5rem+env(safe-area-inset-top))] pb-[env(safe-area-inset-bottom)] ring-0 sm:max-w-none data-open:zoom-in-100 data-closed:zoom-out-100"
      >
        <DialogTitle className="sr-only">{t('label')}</DialogTitle>
        <SearchPanel
          initialText={initialText}
          navigate="replace"
          onDone={() => {
            // The row replaces our entry: Back from the new page goes to where search opened.
            pushed.current = false
            onClose()
          }}
          onEscape={back}
          className="flex-1"
          listClassName="flex-1 pb-4"
          leading={
            <button
              type="button"
              aria-label={t('back')}
              onClick={back}
              className="inline-flex size-11 shrink-0 tap items-center justify-center rounded-full text-foreground outline-none hover:bg-surface focus-visible:ring-3 focus-visible:ring-ring/50 [&_svg]:size-5"
            >
              <ArrowLeftIcon aria-hidden />
            </button>
          }
        />
      </DialogContent>
    </Dialog>
  )
}
