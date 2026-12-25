import type { Identity, OnboardingFlowStep } from '../onboarding.types'

// The order of the steps (specs/onboarding R3-1, OB3-09): with your name, people before groups;
// with an alias, groups first. "Complete your profile" is step 1 of the bar.

const BY_IDENTITY: Record<Identity, readonly OnboardingFlowStep[]> = {
  REAL: ['questions', 'people', 'groups'],
  ALIAS: ['questions', 'groups', 'people'],
}

export function stepOrder(identity: Identity): readonly OnboardingFlowStep[] {
  return BY_IDENTITY[identity]
}

/** "Step 2 of 4" in the questions: the profile counts as the first. */
export function stepPosition(step: OnboardingFlowStep, identity: Identity) {
  const order = stepOrder(identity)
  return { current: order.indexOf(step) + 2, total: order.length + 1 }
}

/** The step after this one, or null at the end. */
export function nextStep(step: OnboardingFlowStep, identity: Identity): OnboardingFlowStep | null {
  const order = stepOrder(identity)
  return order[order.indexOf(step) + 1] ?? null
}
