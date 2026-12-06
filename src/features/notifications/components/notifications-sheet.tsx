'use client'

import { ArrowLeftIcon, SettingsIcon, XIcon } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { useEffect, useId, useRef, useState, type RefObject } from 'react'
import { HoverHint } from '@/components/molecules/hover-hint'
import { Button } from '@/components/ui/button'
import { Sheet, SheetClose, SheetContent, SheetTitle } from '@/components/ui/sheet'
import { cn } from '@/lib/utils'
import { NotificationSettings } from './notification-settings'
import { NotificationsPanel } from './notifications-panel'

type View = 'list' | 'settings'

/**
 * The notifications' panel, from the right (specs/notifications-center, PO 2026-12-03): all the
 * screen's width on a phone, 448px from sm. Its content is asked again each time it opens. The gear
 * swaps the list for the preferences, in the same panel (specs/notification-settings NS-01, Q3):
 * they travel in this chunk, already deferred, not in one of their own (seo.md).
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
  const [view, setView] = useState<View>('list')
  // Moved by the viewer, not opened: only then does the focus follow (NS-01).
  const moved = useRef(false)
  const titleId = useId()
  const gear = useRef<HTMLButtonElement>(null)

  // Reopened, it starts with the list.
  if (!open && view !== 'list') setView('list')

  useEffect(() => {
    if (!moved.current) return
    moved.current = false
    if (view === 'settings') document.getElementById(titleId)?.focus()
    else gear.current?.focus()
  }, [view, titleId])

  function go(next: View) {
    moved.current = true
    setView(next)
  }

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
        <div
          className={cn(
            'flex shrink-0 items-center gap-1 py-2 pr-2',
            view === 'list' ? 'pl-4' : 'pl-2',
          )}
        >
          {/* Icon-only controls say what they do on hover (design-system.md § Globos de ayuda). */}
          {view === 'settings' && (
            <HoverHint label={t('settings.back')} side="bottom" align="start">
              <Button
                variant="ghost"
                size="icon"
                className="size-11"
                aria-label={t('settings.back')}
                onClick={() => go('list')}
              >
                <ArrowLeftIcon aria-hidden />
              </Button>
            </HoverHint>
          )}
          <SheetTitle id={titleId} tabIndex={-1} className="flex-1 type-page-title outline-none">
            {view === 'list' ? t('title') : t('settings.title')}
          </SheetTitle>
          {view === 'list' && (
            <HoverHint label={t('preferences')} side="bottom" align="end">
              <Button
                ref={gear}
                variant="ghost"
                size="icon"
                className="size-11 text-muted-foreground"
                aria-label={t('preferences')}
                onClick={() => go('settings')}
              >
                <SettingsIcon aria-hidden className="size-5" />
              </Button>
            </HoverHint>
          )}
          <SheetClose
            render={
              <Button variant="ghost" size="icon" className="size-11" aria-label={t('close')} />
            }
          >
            <XIcon aria-hidden />
          </SheetClose>
        </div>
        {open && view === 'settings' && (
          <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain border-t pb-[env(safe-area-inset-bottom)]">
            <NotificationSettings />
          </div>
        )}
        {open && view === 'list' && (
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
