// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { parseOnboardingParams } from './onboarding-params.schema'

// The onboarding's URL is user input (specs/onboarding design § 1, security.md § 5).
describe('parseOnboardingParams', () => {
  it('reads the step and the topics', () => {
    expect(parseOnboardingParams({ step: 'groups', topics: 'crypto,macro' })).toEqual({
      step: 'groups',
      topics: ['crypto', 'macro'],
    })
  })

  it('starts at the first step without one or with an unknown one', () => {
    expect(parseOnboardingParams({}).step).toBe('interests')
    expect(parseOnboardingParams({ step: 'admin' }).step).toBe('interests')
    expect(parseOnboardingParams({ step: ['people', 'groups'] }).step).toBe('people')
  })

  it('takes the repeated fields of the step 1 form too', () => {
    expect(parseOnboardingParams({ topics: ['crypto', 'layer-1'] }).topics).toEqual([
      'crypto',
      'layer-1',
    ])
  })

  it('drops what is not a slug and the repeated ones, in lower case', () => {
    expect(
      parseOnboardingParams({ topics: 'Crypto,crypto,../x,<b>,,macro, ai ,a--b' }).topics,
    ).toEqual(['crypto', 'macro', 'ai'])
  })

  it('keeps at most 20 topics', () => {
    const many = Array.from({ length: 30 }, (_, i) => `t${i}`).join(',')
    expect(parseOnboardingParams({ topics: many }).topics).toHaveLength(20)
  })
})
