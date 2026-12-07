'use client'

import { LogOutIcon } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { useState, useTransition } from 'react'
import { useAuthGate } from '@/components/organisms/auth-gate'
import { sendPasswordEmail } from '../actions/send-password-email.action'

const PILL =
  'inline-flex h-10 tap items-center gap-2 self-start rounded-full bg-muted px-4 type-action text-foreground outline-none hover:bg-muted-hover focus-visible:ring-3 focus-visible:ring-ring/50 aria-disabled:cursor-wait aria-disabled:opacity-60 aria-disabled:active:scale-100'

/**
 * "Change password" (specs/profile-menu PM-09): the recovery email to the account's address.
 * Said under the button, not in a toast: sonner never travels with what a page loads first
 * (seo.md). Disabled while it goes out (security.md § 7: no double sending).
 */
export function ChangePasswordButton() {
  const t = useTranslations('settings.account')
  const [pending, startTransition] = useTransition()
  const [said, setSaid] = useState<{ ok: boolean; text: string } | null>(null)

  return (
    <div className="flex flex-col gap-2">
      <button
        type="button"
        aria-disabled={pending || undefined}
        onClick={() => {
          if (pending) return
          setSaid(null)
          startTransition(async () => {
            const result = await sendPasswordEmail()
            setSaid(
              result.ok
                ? { ok: true, text: t('passwordSent') }
                : {
                    ok: false,
                    // api.errors is not sent to the browser: its own words (i18n.md).
                    text: t(
                      result.error === 'api.errors.RATE_LIMITED' ? 'rateLimited' : 'sendFailed',
                    ),
                  },
            )
          })
        }}
        className={PILL}
      >
        {pending ? t('sending') : t('changePassword')}
      </button>
      <p
        role="status"
        className={
          said?.ok === false ? 'type-meta text-destructive' : 'type-meta text-muted-foreground'
        }
      >
        {said?.text}
      </p>
    </div>
  )
}

/** "Log out" (PM-09), as the menu's. */
export function LogOutButton() {
  const tAuth = useTranslations('authGate.menu')
  const { logOut } = useAuthGate()
  const [pending, startTransition] = useTransition()
  return (
    <button
      type="button"
      aria-disabled={pending || undefined}
      onClick={() => {
        // Once: no second log out while the first goes (security.md § 7).
        if (pending) return
        startTransition(async () => {
          await logOut()
        })
      }}
      className={PILL}
    >
      <LogOutIcon aria-hidden className="size-4" />
      {tAuth('logOut')}
    </button>
  )
}
