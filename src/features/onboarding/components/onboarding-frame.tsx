import { ArrowLeftIcon } from 'lucide-react'
import { useTranslations } from 'next-intl'
import type { ReactNode } from 'react'
import { Link } from '@/i18n/navigation'
import { completeOnboarding } from '../actions/complete-onboarding.action'
import { onboardingHref } from '../lib/onboarding-path'
import { ONBOARDING_STEPS } from '../onboarding.constants'
import type { OnboardingStep } from '../onboarding.types'
import { QUIET_PILL } from './pills'
import { StepTitle } from './step-title'

/**
 * What every step has (specs/onboarding OB-02): on top, "Step N of 3" with its bar, Back from the
 * second step and Skip all; then the step's title, its intro and its content. Skip all is a form,
 * so it works without JavaScript (design § 5).
 */
export function OnboardingFrame({
  step,
  topics,
  next,
  children,
}: {
  step: OnboardingStep
  topics: readonly string[]
  /** Where it ends, already checked. */
  next: string
  children: ReactNode
}) {
  const t = useTranslations('onboarding')
  const index = ONBOARDING_STEPS.indexOf(step)
  const current = index + 1
  const total = ONBOARDING_STEPS.length
  const previous = index > 0 ? ONBOARDING_STEPS[index - 1] : undefined

  return (
    <div className="mx-auto flex w-full max-w-[560px] flex-col gap-5 px-4 py-6 md:py-10">
      <div className="flex items-center gap-2">
        {previous ? (
          <Link href={onboardingHref(previous, { topics, next })} className={`${QUIET_PILL} -ml-3`}>
            <ArrowLeftIcon aria-hidden className="size-4" />
            {t('back')}
          </Link>
        ) : (
          <span aria-hidden className="h-11 md:h-10" />
        )}
        <form action={completeOnboarding} className="ml-auto">
          <input type="hidden" name="next" value={next} />
          <button type="submit" className={`${QUIET_PILL} -mr-3`}>
            {t('skipAll')}
          </button>
        </form>
      </div>

      <div className="flex items-center gap-3">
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

      <div key={step} className="flex flex-col gap-5 motion-safe:animate-fade-up">
        <div className="flex flex-col gap-1.5">
          <StepTitle>{t(`${step}.title`)}</StepTitle>
          <p className="type-ui text-muted-foreground">{t(`${step}.intro`)}</p>
        </div>
        {children}
      </div>
    </div>
  )
}
