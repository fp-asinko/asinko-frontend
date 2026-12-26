import type { CSSProperties } from 'react'

type StepProgressProps = {
  current: number
  total: number
  /** The bar's name, e.g. "Your progress". */
  label: string
  /** The progress in words, e.g. "Step 3 of 4": the bar's value and the visible text. */
  valueText: string
}

/**
 * A bar of steps with its words (specs/onboarding OB-02, OB3-09; shared with the investor quiz,
 * specs/investor-quiz D-02). A progressbar with the words as its value; the visible text is for the
 * eye. It grows from the step before when it mounts, and to the next as it changes (R3-12).
 */
export function StepProgress({ current, total, label, valueText }: StepProgressProps) {
  return (
    <div className="flex flex-1 items-center gap-3">
      <div
        role="progressbar"
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={total}
        aria-valuenow={current}
        aria-valuetext={valueText}
        className="h-1.5 flex-1 overflow-hidden rounded-full bg-muted"
      >
        <div
          className="h-full origin-left rounded-full bg-primary transition-transform duration-300 ease-out motion-safe:animate-progress-grow"
          style={
            {
              transform: `scaleX(${total > 0 ? current / total : 0})`,
              '--progress-from': total > 0 ? Math.max(current - 1, 0) / total : 0,
            } as CSSProperties
          }
        />
      </div>
      <span aria-hidden className="shrink-0 type-meta text-muted-foreground tabular-nums">
        {valueText}
      </span>
    </div>
  )
}
