import type { Identity, OnboardingStep } from '../onboarding.types'

// The order of the steps (specs/onboarding R3-1, OB3-09): with your name, people before groups;
// with an alias, groups first. "Complete your profile" is step 1 of the bar.

const BY_IDENTITY: Record<Identity, readonly OnboardingStep[]> = {
  REAL: ['questions', 'people', 'groups'],
  ALIAS: ['questions', 'groups', 'people'],
}

export function stepOrder(identity: Identity): readonly OnboardingStep[] {
  return BY_IDENTITY[identity]
}

/** "Step 2 of 4" in the questions: the profile counts as the first. */
export function stepPosition(step: OnboardingStep, identity: Identity) {
  const order = stepOrder(identity)
  return { current: order.indexOf(step) + 2, total: order.length + 1 }
}

/** The step after this one, or null at the end. */
export function nextStep(step: OnboardingStep, identity: Identity): OnboardingStep | null {
  const order = stepOrder(identity)
  return order[order.indexOf(step) + 1] ?? null
}
