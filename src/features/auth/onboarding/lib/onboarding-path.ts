import type { OnboardingStep } from '../onboarding.types'

/**
 * The onboarding's address for a step (design § 1), without the locale: for the localized Link
 * and router. `next` is where it ends (specs/signup-landing), already checked by safeNext.
 */
export function onboardingHref(step: OnboardingStep, { next }: { next: string }) {
  return { pathname: '/onboarding' as const, query: { step, next } }
}
