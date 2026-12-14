import { useTranslations } from 'next-intl'
import { ONBOARDING_STEPS } from '../onboarding.constants'
import type { OnboardingStep } from '../onboarding.types'

/**
 * "Step N of 3" with its bar (specs/onboarding OB-02), the same on the page and in the modal
 * (R2-3). The bar is a progressbar with the words as its value; the visible text is for the eye.
 */
export function StepProgress({ step }: { step: OnboardingStep }) {
  const t = useTranslations('onboarding')
  const current = ONBOARDING_STEPS.indexOf(step) + 1
  const total = ONBOARDING_STEPS.length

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
        <div
          className="h-full rounded-full bg-primary"
          style={{ width: `${(current / total) * 100}%` }}
        />
      </div>
      <span aria-hidden className="shrink-0 type-meta text-muted-foreground tabular-nums">
        {t('progress', { current, total })}
      </span>
    </div>
  )
}
