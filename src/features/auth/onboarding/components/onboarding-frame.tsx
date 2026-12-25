import { ArrowLeftIcon } from 'lucide-react'
import { useTranslations } from 'next-intl'
import type { ReactNode } from 'react'
import { Link } from '@/i18n/navigation'
import { completeOnboarding } from '../actions/complete-onboarding.action'
import { onboardingHref } from '../lib/onboarding-path'
import { stepOrder, stepPosition } from '../lib/onboarding-steps'
import type { Identity, OnboardingStep } from '../onboarding.types'
import { QUIET_PILL } from './pills'
import { StepProgress } from './step-progress'
import { StepTitle } from './step-title'

/**
 * What every step has (specs/onboarding OB-02, OB3-09): on top, "Step N of 4" with its bar, Back
 * after the first and Skip all; then the step's title, its intro and its content. The order is the
 * identity's (R3-1). Skip all is a form, so it works without JavaScript (design § 5).
 */
export function OnboardingFrame({
  step,
  identity,
  next,
  children,
}: {
  step: OnboardingStep
  identity: Identity
  /** Where it ends, already checked. */
  next: string
  children: ReactNode
}) {
  const t = useTranslations('onboarding')
  const order = stepOrder(identity)
  const previous = order[order.indexOf(step) - 1]
  const { current, total } = stepPosition(step, identity)

  return (
    <div className="mx-auto flex w-full max-w-xl flex-col gap-5 px-4 py-6 md:py-10">
      <div className="flex items-center gap-2">
        {previous ? (
          <Link href={onboardingHref(previous, { next })} className={`${QUIET_PILL} -ml-3`}>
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

      <StepProgress current={current} total={total} />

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
