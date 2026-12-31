'use client'

import { zodResolver } from '@hookform/resolvers/zod'
import { CheckIcon } from 'lucide-react'
import { useEffect, useId, useRef, useState, useTransition } from 'react'
import { useForm, useWatch } from 'react-hook-form'
import { ACTIONS_BAR, FIELD_BOX } from '@/components/molecules/field-styles'
import { StepTitle } from '@/components/molecules/step-title'
import { Field, FieldDescription, FieldError, FieldLabel } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Link } from '@/i18n/navigation'
import { cn } from '@/lib/utils'
import { sendBugReport } from '../actions/send-bug-report.action'
import type { BugReportTexts } from '../bug-report.types'
import {
  bugReportSchema,
  HAPPENED_MIN,
  TEXT_MAX,
  type BugReport,
  type BugReportInput,
} from '../schemas/bug-report.schema'

const FIELDS = ['happened', 'expected', 'email'] as const
type FieldName = (typeof FIELDS)[number]

const PILL =
  'inline-flex min-h-11 tap items-center justify-center rounded-full px-5 type-action font-bold outline-none focus-visible:ring-3 focus-visible:ring-ring/50 aria-disabled:opacity-60 aria-disabled:active:scale-100'

/** The counter shows from 80% of the limit, as in Create a group. */
const NEAR = TEXT_MAX * 0.8
const LOOKS_LIKE_EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

type Props = {
  texts: BugReportTexts
  /** The page someone came from, already validated (BT-18): sent with the report, and the way back. */
  from?: string
  /** Without a session, an optional email to reply (BT-14). */
  askEmail: boolean
}

/**
 * The bug report form (specs/beta BT-14, BT-16, BT-17): what happened, what was expected and,
 * without a session, an email. Sending can't be repeated while it runs; a failure keeps what was
 * written; once sent, thanks and the way back.
 */
export function BugReportForm({ texts, from, askEmail }: Props) {
  const ids = useId()
  const [pending, startTransition] = useTransition()
  const [sendError, setSendError] = useState(false)
  const [sent, setSent] = useState(false)
  const thanksRef = useRef<HTMLHeadingElement>(null)
  const form = useForm<BugReportInput, unknown, BugReport>({
    resolver: zodResolver(bugReportSchema),
    mode: 'onTouched',
    defaultValues: { happened: '', expected: '', email: '', website: '' },
  })
  const { register, formState, setError, setFocus, handleSubmit, control } = form
  const [happened = '', expected = '', email = ''] = useWatch({
    control,
    name: ['happened', 'expected', 'email'],
  })
  const steps = askEmail ? 3 : 2
  const done = {
    happened: happened.trim().length >= HAPPENED_MIN && happened.trim().length <= TEXT_MAX,
    expected: expected.trim().length > 0 && expected.trim().length <= TEXT_MAX,
    email: LOOKS_LIKE_EMAIL.test(email.trim()),
  }

  // The thanks takes the focus: the form it replaces had it (WCAG 2.4.3).
  useEffect(() => {
    if (sent) thanksRef.current?.focus()
  }, [sent])

  const errorOf = (field: FieldName) => {
    const message = formState.errors[field]?.message
    if (!message) return undefined
    return [{ message: texts.errors[field] }]
  }
  const invalid = (field: FieldName) => Boolean(formState.errors[field])
  // Only ids that exist: the error's, while there is one.
  const describedBy = (field: FieldName, hint?: string) =>
    [hint, invalid(field) ? `${ids}-${field}-error` : undefined].filter(Boolean).join(' ') ||
    undefined

  const onSubmit = handleSubmit((values) => {
    if (pending) return
    setSendError(false)
    startTransition(async () => {
      const result = await sendBugReport({ ...values, from })
      if (result.ok) {
        setSent(true)
        return
      }
      const fields = FIELDS.filter((field) => result.fieldErrors?.[field]?.length)
      for (const field of fields) setError(field, { message: `bugReport.errors.${field}` })
      if (fields[0]) setFocus(fields[0])
      else setSendError(true)
    })
  })

  if (sent) {
    return (
      <div role="status" className="flex flex-col items-start gap-3 rounded-2xl bg-surface p-5">
        <span className="flex size-10 items-center justify-center rounded-full bg-primary text-primary-foreground">
          <CheckIcon aria-hidden className="size-5" />
        </span>
        <h2 ref={thanksRef} tabIndex={-1} className="type-post-title outline-none">
          {texts.thanks}
        </h2>
        <p className="type-post-body text-muted-foreground">{texts.thanksBody}</p>
        {/* `from` is a full path with its locale (from the address bar), so a plain link. */}
        {from ? (
          <a href={from} className={cn(PILL, 'bg-muted hover:bg-muted-hover')}>
            {texts.back}
          </a>
        ) : (
          <Link href="/" className={cn(PILL, 'bg-muted hover:bg-muted-hover')}>
            {texts.back}
          </Link>
        )}
      </div>
    )
  }

  return (
    <form noValidate onSubmit={onSubmit} className="flex flex-col gap-6">
      <Field data-invalid={invalid('happened') || undefined} className="gap-2">
        <div className="flex items-baseline justify-between gap-2">
          <FieldLabel htmlFor={`${ids}-happened`}>
            <StepTitle n={1} total={steps} done={done.happened}>
              {texts.happened}
            </StepTitle>
          </FieldLabel>
          {happened.length >= NEAR && (
            <span
              id={`${ids}-happened-count`}
              className={cn(
                'type-meta tabular-nums',
                happened.length > TEXT_MAX ? 'text-destructive' : 'text-muted-foreground',
              )}
            >
              {happened.length}/{TEXT_MAX}
            </span>
          )}
        </div>
        <Textarea
          id={`${ids}-happened`}
          rows={5}
          {...register('happened')}
          aria-invalid={invalid('happened') || undefined}
          aria-required
          aria-describedby={describedBy(
            'happened',
            happened.length >= NEAR
              ? `${ids}-happened-hint ${ids}-happened-count`
              : `${ids}-happened-hint`,
          )}
          className={cn(FIELD_BOX, 'min-h-32 py-3')}
        />
        <FieldDescription id={`${ids}-happened-hint`} className="type-meta">
          {texts.happenedHint}
        </FieldDescription>
        <FieldError
          id={`${ids}-happened-error`}
          errors={errorOf('happened')}
          className="type-meta"
        />
      </Field>

      <Field data-invalid={invalid('expected') || undefined} className="gap-2">
        <FieldLabel htmlFor={`${ids}-expected`}>
          <StepTitle n={2} total={steps} done={done.expected}>
            {texts.expected}
          </StepTitle>
        </FieldLabel>
        <Textarea
          id={`${ids}-expected`}
          rows={3}
          {...register('expected')}
          aria-invalid={invalid('expected') || undefined}
          aria-describedby={describedBy('expected')}
          className={cn(FIELD_BOX, 'min-h-24 py-3')}
        />
        <FieldError
          id={`${ids}-expected-error`}
          errors={errorOf('expected')}
          className="type-meta"
        />
      </Field>

      {askEmail && (
        <Field data-invalid={invalid('email') || undefined} className="gap-2">
          <FieldLabel htmlFor={`${ids}-email`}>
            <StepTitle n={3} total={steps} done={done.email}>
              {texts.email}
            </StepTitle>
          </FieldLabel>
          <Input
            id={`${ids}-email`}
            type="email"
            autoComplete="email"
            {...register('email')}
            aria-invalid={invalid('email') || undefined}
            aria-describedby={describedBy('email', `${ids}-email-hint`)}
            className={cn(FIELD_BOX, 'h-12')}
          />
          <FieldDescription id={`${ids}-email-hint`} className="type-meta">
            {texts.emailHint}
          </FieldDescription>
          <FieldError id={`${ids}-email-error`} errors={errorOf('email')} className="type-meta" />
        </Field>
      )}

      {/* The trap (BT-19): out of sight and of the keyboard, not display:none, which bots skip. */}
      <div
        aria-hidden
        className="pointer-events-none absolute -left-[9999px] size-px overflow-hidden"
      >
        <label htmlFor={`${ids}-website`}>Website</label>
        <input id={`${ids}-website`} tabIndex={-1} autoComplete="off" {...register('website')} />
      </div>

      <p className="-mt-2 type-meta text-muted-foreground">{texts.context}</p>
      {sendError && (
        <p role="alert" className="-mt-2 type-meta text-destructive">
          {texts.errors.send}
        </p>
      )}
      {/* In phones it sticks over the bottom bar while the form is filled (BT-24). */}
      <div data-sticky-actions className={cn(ACTIONS_BAR, 'mt-0')}>
        {/* aria-disabled, not disabled: the button keeps the focus while it sends (WCAG 2.4.3). */}
        <button
          type="submit"
          aria-disabled={pending || undefined}
          className={cn(PILL, 'bg-primary text-primary-foreground hover:bg-primary/90')}
        >
          {pending ? texts.sending : texts.send}
        </button>
        {/* The label changes inside the focused button: said aloud too (WCAG 4.1.3). */}
        <span role="status" className="sr-only">
          {pending ? texts.sending : ''}
        </span>
      </div>
    </form>
  )
}
