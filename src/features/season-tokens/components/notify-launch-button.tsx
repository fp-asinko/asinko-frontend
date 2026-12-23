'use client'

import { CheckIcon } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { useEffect, useRef, useState, useTransition } from 'react'
import { useAuthGate } from '@/components/organisms/auth-gate'
import { cn } from '@/lib/utils'
import { joinWaitlist } from '../actions/join-waitlist.action'
import type { WaitlistStatus } from '../season-tokens.types'

/**
 * "Notify me at launch" (specs/season-tokens-banner ST-08 to ST-12). A guest gets the account
 * modal; with a session it joins the list and turns into "You're on the list". The button goes away
 * under the focus, so the focus moves to the confirmation, which a screen reader then reads.
 */
export function NotifyLaunchButton({ status }: { status: WaitlistStatus }) {
  const t = useTranslations('seasonTokens')
  const { requireAccount, openGate } = useAuthGate()
  const [joined, setJoined] = useState(status === 'joined')
  const [justJoined, setJustJoined] = useState(false)
  const [error, setError] = useState(false)
  const [pending, startTransition] = useTransition()
  const confirmation = useRef<HTMLParagraphElement>(null)

  useEffect(() => {
    if (justJoined) confirmation.current?.focus()
  }, [justJoined])

  if (joined) {
    return (
      <p
        ref={confirmation}
        tabIndex={-1}
        className="flex h-11 items-center gap-1.5 type-action outline-none"
      >
        <CheckIcon aria-hidden className="size-4 text-brand-dot" />
        {t('joined')}
      </p>
    )
  }

  function notify() {
    if (pending || !requireAccount('notify')) return
    setError(false)
    startTransition(async () => {
      const result = await joinWaitlist()
      if (result.ok) {
        setJoined(true)
        setJustJoined(true)
      } else if (result.error === 'api.errors.UNAUTHENTICATED') openGate('notify')
      else setError(true)
    })
  }

  return (
    <div className="flex flex-col items-start gap-2">
      <button
        type="button"
        onClick={notify}
        aria-disabled={pending || undefined}
        className={cn(
          'inline-flex h-11 tap items-center justify-center rounded-full bg-brand-dot px-5 type-action text-brand-dot-foreground outline-none hover:bg-brand-dot/90',
          'focus-visible:ring-2 focus-visible:ring-primary-foreground focus-visible:ring-offset-2 focus-visible:ring-offset-primary',
          'dark:focus-visible:ring-foreground dark:focus-visible:ring-offset-surface',
          'aria-disabled:cursor-wait aria-disabled:active:scale-100',
        )}
      >
        {t('notify')}
      </button>
      {error && (
        <p role="alert" className="type-meta text-primary-foreground/75 dark:text-muted-foreground">
          {t('error')}
        </p>
      )}
    </div>
  )
}
