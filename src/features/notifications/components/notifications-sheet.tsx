'use client'

import { SettingsIcon, XIcon } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { useRef, type RefObject } from 'react'
import { ComingSoon } from '@/components/molecules/coming-soon'
import { Button } from '@/components/ui/button'
import { Sheet, SheetClose, SheetContent, SheetTitle } from '@/components/ui/sheet'
import { NotificationsPanel } from './notifications-panel'

/**
 * The notifications' panel, from the right (specs/notifications-center, PO 2026-12-03): all the
 * screen's width on a phone, 448px from sm. Its content is asked again each time it opens.
 */
export function NotificationsSheet({
  open,
  onOpenChange,
  returnFocusTo,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  returnFocusTo: RefObject<HTMLButtonElement | null>
}) {
  const t = useTranslations('notifications')
  // Left for a notification's place: focus stays there (its comment takes it), not on the bell.
  const leaving = useRef(false)

  function finalFocus() {
    if (!leaving.current) return returnFocusTo.current
    leaving.current = false
    return false
  }

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="right"
        showCloseButton={false}
        // The trigger lives outside the Dialog, so focus is returned to it explicitly.
        finalFocus={finalFocus}
        className="gap-0 pt-[env(safe-area-inset-top)] data-[side=right]:w-full motion-reduce:transition-none data-[side=right]:sm:max-w-md"
      >
        <div className="flex shrink-0 items-center gap-1 py-2 pr-2 pl-4">
          <SheetTitle className="flex-1 type-page-title">{t('title')}</SheetTitle>
          {/* The preferences, in a later sprint (MVP-212, NC-16). */}
          <ComingSoon
            label={t('preferences')}
            placement="below-end"
            className="inline-flex size-11 items-center justify-center rounded-full text-muted-foreground hover:bg-surface"
          >
            <SettingsIcon aria-hidden className="size-5" />
          </ComingSoon>
          <SheetClose
            render={
              <Button variant="ghost" size="icon" className="size-11" aria-label={t('close')} />
            }
          >
            <XIcon aria-hidden />
          </SheetClose>
        </div>
        {open && (
          <NotificationsPanel
            onLeave={() => {
              leaving.current = true
              onOpenChange(false)
            }}
          />
        )}
      </SheetContent>
    </Sheet>
  )
}
