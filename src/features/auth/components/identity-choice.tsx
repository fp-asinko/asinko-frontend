'use client'

import { AtSignIcon, UserRoundIcon } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { useId } from 'react'
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group'
import { IDENTITIES, type ProfileInput } from '../schemas/auth.schema'

type Identity = NonNullable<ProfileInput['identity']>

/**
 * How you appear, as two cards (specs/onboarding OB3-02, R3-12), as the simulation: with your name
 * (real name and photo) or with an alias (only your @username). A radio group: one Tab stop and the
 * arrows to move. Each radio is named by its title and described by its line; the chosen card gets
 * a dark border.
 */
export function IdentityChoice({
  labelledBy,
  value,
  onChange,
}: {
  /** The id of the visible label that names the group. */
  labelledBy: string
  value: Identity | undefined
  onChange: (value: Identity) => void
}) {
  const t = useTranslations('auth.identity')
  const ids = useId()
  return (
    <RadioGroup
      aria-labelledby={labelledBy}
      aria-required
      value={value ?? null}
      onValueChange={(next) => onChange(next as Identity)}
      className="grid grid-cols-2 gap-2"
    >
      {IDENTITIES.map((option) => {
        const real = option === 'REAL'
        const Icon = real ? UserRoundIcon : AtSignIcon
        return (
          // Not a label: Base UI's hidden input inside it would take its text as its name. The radio
          // covers the whole card, transparent, and takes the taps.
          <div
            key={option}
            className="relative flex min-w-0 tap items-center justify-start gap-2.5 rounded-xl border border-border bg-background px-3 py-2.5 text-left hover:border-border-strong has-focus-visible:ring-3 has-focus-visible:ring-ring/50 has-data-checked:border-foreground has-data-checked:ring-1 has-data-checked:ring-foreground"
          >
            <RadioGroupItem
              value={option}
              aria-labelledby={`${ids}-${option}`}
              aria-describedby={`${ids}-${option}-sub`}
              className="absolute inset-0 z-10 aspect-auto size-auto rounded-xl border-0 bg-transparent opacity-0 after:hidden"
            />
            <span
              aria-hidden
              className="hidden size-8 shrink-0 items-center justify-center rounded-full bg-muted sm:flex"
            >
              <Icon className="size-4.5" />
            </span>
            <span className="flex min-w-0 flex-col gap-px">
              <span id={`${ids}-${option}`} className="type-ui font-bold">
                {t(real ? 'real' : 'alias')}
              </span>
              <span id={`${ids}-${option}-sub`} className="type-meta text-muted-foreground">
                {t(real ? 'realSub' : 'aliasSub')}
              </span>
            </span>
          </div>
        )
      })}
    </RadioGroup>
  )
}
