'use client'

import { cva } from 'class-variance-authority'
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group'
import { cn } from '@/lib/utils'

// The radio covers the whole option, transparent: it takes the taps and the focus, without a dot.
const COVERING_RADIO =
  '[&_[data-slot=radio-group-item]]:absolute [&_[data-slot=radio-group-item]]:inset-0 [&_[data-slot=radio-group-item]]:aspect-auto [&_[data-slot=radio-group-item]]:size-auto [&_[data-slot=radio-group-item]]:opacity-0'

/** A pill: 40px tall, or 32px for many short options (a deadline's shortcuts); or a quiz's box. */
const pill = cva(
  'inline-flex tap cursor-pointer items-center rounded-full bg-muted text-foreground hover:bg-muted-hover has-data-checked:bg-primary has-data-checked:text-primary-foreground has-data-checked:hover:bg-primary/85 has-focus-visible:ring-3 has-focus-visible:ring-ring/50',
  {
    variants: {
      size: {
        // A comfortable target (WCAG 2.5.8 asks 24px), with the radio's dot.
        md: 'h-10 gap-2 px-4 type-action',
        // Only the name: the black pill says which one is chosen.
        sm: 'h-8 px-3 type-action [&_[data-slot=radio-group-item]]:sr-only',
        // Two columns of 40px white pills with a line, the text on the left and no dot (specs/onboarding R3-12): a
        // long option breaks in two lines and the pill grows with it.
        grid: `relative min-h-10 border border-faint bg-background px-3.5 py-2 text-left type-action leading-tight hover:bg-surface has-data-checked:border-primary ${COVERING_RADIO} [&_[data-slot=radio-group-item]]:rounded-full`,
        // One under the other, 48px boxes with a soft line (specs/investor-quiz, the simulation's
        // quiz): the scale of a statement, the main action of the screen.
        list: `relative min-h-12 rounded-xl border border-border bg-background px-4 py-3 text-left type-post-body font-semibold hover:bg-surface has-data-checked:border-primary ${COVERING_RADIO} [&_[data-slot=radio-group-item]]:rounded-xl`,
      },
    },
    defaultVariants: { size: 'md' },
  },
)

/** How the options sit: wrapped pills, two columns or a list. */
const group = cva('', {
  variants: {
    size: {
      md: 'flex w-auto flex-wrap gap-2',
      sm: 'flex w-auto flex-wrap gap-1.5',
      grid: 'grid w-full grid-cols-2 gap-2',
      list: 'flex w-full flex-col gap-2',
    },
  },
})

/** One option: its value and what it says. */
export type Choice<Value extends string> = { value: Value; label: string }

/**
 * A few options as gray pills, one chosen (specs/thesis-create TC-05, TC-07): a radio group,
 * one Tab stop and the arrows to move, with the radio's dot inside each pill. The chosen one goes
 * black, as the main pills (design-system.md § Píldora gris).
 */
export function ChoiceGroup<Value extends string>({
  id,
  labelledBy,
  describedBy,
  options,
  value,
  onChange,
  invalid = false,
  required = false,
  size = 'md',
}: {
  id?: string
  /** The id of the visible label that names the group. */
  labelledBy: string
  describedBy?: string
  options: readonly Choice<Value>[]
  value: Value | undefined
  onChange: (value: Value) => void
  invalid?: boolean
  /** One has to be chosen: said to assistive technology. */
  required?: boolean
  size?: 'md' | 'sm' | 'grid' | 'list'
}) {
  return (
    <RadioGroup
      id={id}
      aria-labelledby={labelledBy}
      aria-describedby={describedBy}
      aria-invalid={invalid || undefined}
      aria-required={required || undefined}
      // Empty is "none chosen yet": Base UI takes null for it.
      value={value ?? null}
      onValueChange={(next) => onChange(next as Value)}
      // As wide as its pills (the radio group is w-full): what follows fits beside them.
      className={group({ size })}
    >
      {options.map((option) => (
        <label
          key={option.value}
          // The focus ring on the whole pill: the dot alone is too small to show it (on black too).
          className={cn(pill({ size }), invalid && 'ring-2 ring-destructive/40')}
        >
          <RadioGroupItem
            value={option.value}
            // On the black pill, the dot inverts with it.
            className="focus-visible:ring-0 data-checked:border-primary-foreground"
          />
          {option.label}
        </label>
      ))}
    </RadioGroup>
  )
}
