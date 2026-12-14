import type { OnboardingStep } from '../onboarding.types'

/**
 * The onboarding's address for a step (design § 1), without the locale: for the localized Link
 * and router. `next` is where it ends (specs/signup-landing), already checked by safeNext.
 */
export function onboardingHref(
  step: OnboardingStep,
  { topics = [], next }: { topics?: readonly string[]; next: string },
) {
  return {
    pathname: '/onboarding' as const,
    query: {
      step,
      ...(topics.length > 0 ? { topics: topics.join(',') } : {}),
      next,
    },
  }
}
