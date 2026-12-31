'use client'

import { BugIcon, FlaskConicalIcon, TargetIcon, type LucideIcon } from 'lucide-react'
import { useRef, useState, type ReactNode } from 'react'
import { useBugReportPath } from '@/components/organisms/app-shell/use-bug-report-path'
import { AsinkoLogo } from '@/components/ui/asinko-logo'
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog'
import { Link } from '@/i18n/navigation'
import { writeBetaWelcomeSeen } from '@/lib/beta-welcome'
import type { BetaWelcomeTexts } from './beta-welcome.types'

const PILL =
  'inline-flex min-h-11 tap items-center justify-center rounded-full px-4 type-action outline-none focus-visible:ring-3 focus-visible:ring-ring/50'

/** One of the three points (BT-26): its icon in a grey circle, a bold line and the detail. */
function Point({
  icon: Icon,
  title,
  children,
}: {
  icon: LucideIcon
  title: string
  children: ReactNode
}) {
  return (
    <li className="flex gap-3">
      <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-muted text-foreground">
        <Icon aria-hidden className="size-4.5" />
      </span>
      <div className="min-w-0 pt-0.5">
        <p className="type-action text-foreground">{title}</p>
        <p className="mt-0.5 type-small text-muted-foreground">{children}</p>
      </div>
    </li>
  )
}

/**
 * The welcome itself (BT-07, BT-08, BT-10): what Asinko is, that it's a beta and where to report a
 * bug. Closing it in any way remembers it in this browser.
 */
export function BetaWelcomeDialog({ texts }: { texts: BetaWelcomeTexts }) {
  const [open, setOpen] = useState(true)
  const ok = useRef<HTMLButtonElement>(null)
  const bugReport = useBugReportPath()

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
      <DialogContent
        closeLabel={texts.close}
        initialFocus={ok}
        className="gap-5 overflow-hidden sm:max-w-md"
      >
        {/* The logo and its beta pill, as in the top bar (BT-26). Decorative: the title names it. */}
        <div
          aria-hidden
          className="-mx-4 -mt-4 flex items-baseline gap-2.5 border-b bg-surface px-5 pt-6 pb-5"
        >
          <AsinkoLogo label="" className="h-7" />
          <span className="rounded-full bg-muted px-2 py-0.5 type-meta text-muted-foreground italic">
            {texts.badge}
          </span>
        </div>
        <DialogTitle className="text-xl leading-tight font-bold tracking-tight text-balance">
          {texts.title}
        </DialogTitle>
        <DialogDescription render={<div />}>
          <ul className="flex flex-col gap-4">
            <Point icon={TargetIcon} title={texts.whatTitle}>
              {texts.what}
            </Point>
            <Point icon={FlaskConicalIcon} title={texts.betaTitle}>
              {texts.beta}
            </Point>
            <Point icon={BugIcon} title={texts.reportTitle}>
              {texts.report}
            </Point>
          </ul>
        </DialogDescription>
        <div className="flex flex-col-reverse gap-2 pt-1 sm:flex-row sm:justify-end">
          {/* The bug report's page, and the welcome is done (BT-07, BT-12). */}
          <Link
            href={bugReport}
            onClick={close}
            className={`${PILL} bg-muted text-foreground hover:bg-muted-hover`}
          >
            {texts.reportBug}
          </Link>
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
