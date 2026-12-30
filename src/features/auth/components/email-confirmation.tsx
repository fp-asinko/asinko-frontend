'use client'

import { zodResolver } from '@hookform/resolvers/zod'
import { useTranslations } from 'next-intl'
import { useEffect, useId, useRef, useState, useTransition } from 'react'
import { useForm } from 'react-hook-form'
import { Button } from '@/components/ui/button'
import type { Landing } from '@/lib/auth/landing'
import { confirmEmail } from '../actions/confirm-email.action'
import { resendConfirmation } from '../actions/resend-confirmation.action'
import { useAuthForm } from '../hooks/use-auth-form'
import { recoverSchema, type RecoverInput } from '../schemas/auth.schema'
import { AuthField, FormAlert } from './auth-field'
import { RESEND_SECONDS } from './recover-form'

const SECONDARY =
  'h-11 rounded-full bg-muted font-semibold hover:bg-muted-hover aria-disabled:opacity-50'
const LINK = 'mx-auto min-h-6 type-ui font-semibold text-foreground underline underline-offset-2'

/**
 * "Check your email" (specs/launch-0104 LA-40, LA-43): where the link went, "Send it again" after a
 * minute and "Use another email". `sendNow` sends it as it opens: from the login, for an account
 * that never confirmed (LA-44). In the recovery's deferred chunk (design.md § 3.3).
 */
export function CheckEmail({
  email,
  next,
  landing,
  sendNow = false,
  onUseAnother,
}: {
  email: string
  next: string
  landing: Landing
  sendNow?: boolean
  onUseAnother?: () => void
}) {
  const t = useTranslations('auth')
  const [pending, startTransition] = useTransition()
  const [alert, setAlert] = useState<string | null>(null)
  // Supabase just sent one: the first "Send it again" waits a minute (as Supabase does).
  const [wait, setWait] = useState(sendNow ? 0 : RESEND_SECONDS)
  // Each new link: the status is read again, with the focus on it.
  const [sends, setSends] = useState(0)
  const status = useRef<HTMLParagraphElement>(null)
  const sentOnOpen = useRef(false)
  const waitId = useId()

  function send() {
    setAlert(null)
    startTransition(async () => {
      const result = await resendConfirmation({ email, next, landing })
      if (result.ok) {
        setSends((count) => count + 1)
        setWait(RESEND_SECONDS)
      } else setAlert(t(result.error.replace(/^auth\./, '') as Parameters<typeof t>[0]))
    })
  }

  useEffect(() => {
    if (!sendNow || sentOnOpen.current) return
    sentOnOpen.current = true
    send()
    // Once, as it opens.
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only on mount
  }, [])

  useEffect(() => {
    if (wait <= 0) return
    const timer = setTimeout(() => setWait((left) => left - 1), 1000)
    return () => clearTimeout(timer)
  }, [wait])

  // It replaces the form, which had the focus: the status takes it and is read.
  useEffect(() => {
    status.current?.focus()
  }, [sends])

  const blocked = pending || wait > 0
  return (
    <div className="flex flex-col gap-3.5">
      {/* No outline: only the code focuses it, to have it read. */}
      <p ref={status} tabIndex={-1} role="status" className="type-ui outline-none">
        {sends > 0 ? t('confirm.resent', { email }) : t('confirm.checkEmail', { email })}
      </p>
      <FormAlert message={alert} />
      <Button
        type="button"
        variant="secondary"
        size="lg"
        aria-disabled={blocked || undefined}
        // A fixed name: a countdown in it would be read again every second.
        aria-label={t('confirm.resend')}
        aria-describedby={wait > 0 ? waitId : undefined}
        onClick={() => {
          if (!blocked) send()
        }}
        className={SECONDARY}
      >
        <span aria-hidden>
          {pending
            ? t('confirm.pending')
            : wait > 0
              ? t('confirm.resendIn', { seconds: wait })
              : t('confirm.resend')}
        </span>
      </Button>
      <span id={waitId} hidden>
        {t('confirm.resendWait')}
      </span>
      {onUseAnother && (
        <button type="button" className={LINK} onClick={onUseAnother}>
          {t('confirm.useAnother')}
        </button>
      )}
    </div>
  )
}

/**
 * "Confirm your email" (LA-42, LA-43): back from the email's link, [Continue] spends its token,
 * so a mail scanner that opened the link did not. Confirmed, the page goes on to the welcome step
 * with the session. Expired or used: the message, "Log in", and a new link to the email written.
 */
export function ConfirmEmailStep({
  next,
  landing,
  onLogIn,
}: {
  next: string
  landing: Landing
  onLogIn: () => void
}) {
  const t = useTranslations('auth')
  const [pending, startTransition] = useTransition()
  const [alert, setAlert] = useState<string | null>(null)
  const [expired, setExpired] = useState(false)
  const status = useRef<HTMLParagraphElement>(null)

  useEffect(() => {
    if (expired) status.current?.focus()
  }, [expired])

  if (expired) {
    return (
      <div className="flex flex-col gap-3.5">
        {/* Read once, as it takes the focus: no role="alert" too, or it is read twice. */}
        <p ref={status} tabIndex={-1} className="type-ui outline-none">
          {t('confirm.expired')}
        </p>
        <NewLinkForm next={next} landing={landing} />
        <button type="button" className={LINK} onClick={onLogIn}>
          {t('confirm.login')}
        </button>
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-3.5">
      <p className="type-ui">{t('confirm.prompt')}</p>
      <FormAlert message={alert} />
      <Button
        type="button"
        size="lg"
        aria-disabled={pending || undefined}
        onClick={() => {
          if (pending) return
          setAlert(null)
          startTransition(async () => {
            const result = await confirmEmail()
            if (result.ok) {
              // A path of this site with its locale (safeNext on the server): a full navigation,
              // so the page comes with the session and opens the welcome step (as from Google).
              window.location.assign(result.data.destination)
            } else if (result.error === 'auth.confirm.expired') setExpired(true)
            else setAlert(t(result.error.replace(/^auth\./, '') as Parameters<typeof t>[0]))
          })
        }}
        className="h-11 rounded-full font-semibold aria-disabled:opacity-35"
      >
        {pending ? t('confirm.continuing') : t('confirm.continue')}
      </Button>
    </div>
  )
}

/** The email the account was created with, for a new link (LA-43). */
function NewLinkForm({ next, landing }: { next: string; landing: Landing }) {
  const t = useTranslations('auth')
  const ids = useId()
  const [sentTo, setSentTo] = useState<string | null>(null)
  const form = useForm<RecoverInput>({
    resolver: zodResolver(recoverSchema),
    defaultValues: { email: '' },
  })
  const { submit, pending, alert, error } = useAuthForm(
    form,
    (values) => resendConfirmation({ email: values.email, next, landing }),
    () => setSentTo(form.getValues('email').trim()),
  )

  if (sentTo !== null) return <CheckEmail email={sentTo} next={next} landing={landing} />
  return (
    <form noValidate onSubmit={submit} className="flex flex-col gap-3.5">
      <p className="type-ui text-muted-foreground">{t('confirm.expiredHint')}</p>
      <FormAlert message={alert} />
      <AuthField
        id={`${ids}-email`}
        label={t('fields.email.label')}
        type="email"
        autoComplete="email"
        inputMode="email"
        autoCapitalize="none"
        field={form.register('email')}
        error={error('email')}
      />
      <Button
        type="submit"
        size="lg"
        aria-disabled={pending || undefined}
        className="h-11 rounded-full font-semibold aria-disabled:opacity-35"
      >
        {pending ? t('confirm.pending') : t('confirm.requestNew')}
      </Button>
    </form>
  )
}
