// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { parseOnboardingParams } from './onboarding-params.schema'

// The onboarding's URL is user input (specs/onboarding design § 1, security.md § 5).
describe('parseOnboardingParams', () => {
  it('reads the step', () => {
    expect(parseOnboardingParams({ step: 'groups' })).toEqual({ step: 'groups' })
  })

  it('starts at the questions without a step or with an unknown one, the old topics too', () => {
    expect(parseOnboardingParams({}).step).toBe('questions')
    expect(parseOnboardingParams({ step: 'admin' }).step).toBe('questions')
    expect(parseOnboardingParams({ step: 'interests' }).step).toBe('questions')
    expect(parseOnboardingParams({ step: ['people', 'groups'] }).step).toBe('people')
  })
})
