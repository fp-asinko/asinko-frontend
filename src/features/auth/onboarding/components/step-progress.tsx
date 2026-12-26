import { useTranslations } from 'next-intl'
import type { CSSProperties } from 'react'

/**
 * "Step N of 4" with its bar (specs/onboarding OB-02, OB3-09), the same on the page and in the
 * modal (R2-3): "Complete your profile" is the first. The bar is a progressbar with the words as
 * its value; the visible text is for the eye.
 */
export function StepProgress({ current, total }: { current: number; total: number }) {
  const t = useTranslations('onboarding')

  return (
    <div className="flex flex-1 items-center gap-3">
      <div
        role="progressbar"
        aria-label={t('progressLabel')}
        aria-valuemin={1}
        aria-valuemax={total}
        aria-valuenow={current}
        aria-valuetext={t('progress', { current, total })}
        className="h-1.5 flex-1 overflow-hidden rounded-full bg-muted"
      >
        {/* Grows from the step before when it mounts, and to the next as it changes (R3-12). */}
        <div
          className="h-full origin-left rounded-full bg-primary transition-transform duration-300 ease-out motion-safe:animate-progress-grow"
          style={
            {
              transform: `scaleX(${current / total})`,
              '--progress-from': Math.max(current - 1, 0) / total,
            } as CSSProperties
          }
        />
      </div>
      <span aria-hidden className="shrink-0 type-meta text-muted-foreground tabular-nums">
        {t('progress', { current, total })}
      </span>
    </div>
  )
}
