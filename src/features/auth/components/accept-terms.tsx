'use client'

import { useTranslations } from 'next-intl'
import type { ReactNode } from 'react'
import { Controller, type Control, type FieldValues, type Path } from 'react-hook-form'
import { ComingSoon } from '@/components/molecules/coming-soon'
import { useAuthGate } from '@/components/organisms/auth-gate'
import { Checkbox } from '@/components/ui/checkbox'
import { Field, FieldError, FieldLabel } from '@/components/ui/field'
import { Link } from '@/i18n/navigation'

/**
 * "I'm 18 or older and I accept the Terms and the Privacy Policy" (specs/auth AU-05, Q1). The
 * links open the pages in another tab, so what was written stays (specs/launch-0104 LA-11);
 * "Coming soon" until they are published (LA-13).
 */
export function AcceptTerms<Values extends FieldValues & { accepted: boolean }>({
  id,
  control,
  error,
}: {
  id: string
  /** The form's control: sign up or choosing the username, both with `accepted`. */
  control: Control<Values>
  error?: string
}) {
  const t = useTranslations('auth.fields.accepted')
  const errorId = `${id}-error`
  const { legalPublished } = useAuthGate()
  const legal = (slug: 'terms' | 'privacy', chunks: ReactNode) =>
    legalPublished ? (
      <Link
        href={`/${slug}`}
        target="_blank"
        rel="noopener noreferrer"
        className="text-foreground underline underline-offset-2"
      >
        {chunks}
      </Link>
    ) : (
      <ComingSoon label={t(slug)} className="text-foreground underline underline-offset-2">
        {chunks}
      </ComingSoon>
    )

  return (
    <Field
      orientation="horizontal"
      data-invalid={error ? true : undefined}
      className="items-start gap-2.5"
    >
      <Controller
        control={control}
        name={'accepted' as Path<Values>}
        render={({ field }) => (
          <Checkbox
            id={id}
            name={field.name}
            inputRef={field.ref}
            checked={field.value === true}
            onCheckedChange={(checked) => field.onChange(checked === true)}
            onBlur={field.onBlur}
            aria-invalid={error ? true : undefined}
            aria-describedby={error ? errorId : undefined}
            // On the first line of the text.
            className="mt-0.5 size-4.5"
          />
        )}
      />
      <div className="flex flex-col gap-1">
        {/* block, not the label's flex: with flex each link became a column of its own. */}
        <FieldLabel
          htmlFor={id}
          className="block type-meta leading-relaxed font-normal text-muted-foreground"
        >
          {t.rich('label', {
            terms: (chunks) => legal('terms', chunks),
            privacy: (chunks) => legal('privacy', chunks),
          })}
        </FieldLabel>
        {error && <FieldError id={errorId}>{error}</FieldError>}
      </div>
    </Field>
  )
}
