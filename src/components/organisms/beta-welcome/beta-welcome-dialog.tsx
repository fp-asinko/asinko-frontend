'use client'

import { useRef, useState } from 'react'
import { useBugReportHref } from '@/components/organisms/app-shell/use-bug-report-href'
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog'
import { writeBetaWelcomeSeen } from '@/lib/beta-welcome'
import type { BetaWelcomeTexts } from './beta-welcome.types'

const PILL =
  'inline-flex min-h-11 tap items-center justify-center rounded-full px-4 type-action outline-none focus-visible:ring-3 focus-visible:ring-ring/50'

/**
 * The welcome itself (BT-07, BT-08, BT-10): what Asinko is, that it's a beta and where to report a
 * bug. Closing it in any way remembers it in this browser.
 */
export function BetaWelcomeDialog({
  version,
  texts,
}: {
  version: string
  texts: BetaWelcomeTexts
}) {
  const [open, setOpen] = useState(true)
  const ok = useRef<HTMLButtonElement>(null)
  const bugReport = useBugReportHref(version)

  function close() {
    writeBetaWelcomeSeen()
    setOpen(false)
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next) close()
      }}
    >
      <DialogContent closeLabel={texts.close} initialFocus={ok} className="gap-4 sm:max-w-md">
        <DialogTitle className="pr-8 text-xl leading-tight font-bold tracking-tight">
          {texts.title}
        </DialogTitle>
        <DialogDescription render={<div />} className="flex flex-col gap-3">
          <p className="text-foreground">{texts.what}</p>
          <p>{texts.beta}</p>
          <p>{texts.report}</p>
        </DialogDescription>
        <div className="flex flex-wrap justify-end gap-2 pt-1">
          {/* Opens the person's email app, and the welcome is done (BT-07, BT-12). */}
          <a
            href={bugReport}
            onClick={close}
            className={`${PILL} bg-muted text-foreground hover:bg-muted-hover`}
          >
            {texts.reportBug}
          </a>
          <button
            ref={ok}
            type="button"
            onClick={close}
            className={`${PILL} bg-primary text-primary-foreground hover:bg-primary/90`}
          >
            {texts.ok}
          </button>
        </div>
      </DialogContent>
    </Dialog>
  )
}
