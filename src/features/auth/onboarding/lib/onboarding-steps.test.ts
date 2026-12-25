// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { nextStep, stepOrder, stepPosition } from './onboarding-steps'

describe('stepOrder (OB3-09)', () => {
  it('puts people before groups with your name, and groups first with an alias', () => {
    expect(stepOrder('REAL')).toEqual(['questions', 'people', 'groups'])
    expect(stepOrder('ALIAS')).toEqual(['questions', 'groups', 'people'])
  })

  it('counts the profile as step 1 of 4', () => {
    expect(stepPosition('questions', 'REAL')).toEqual({ current: 2, total: 4 })
    expect(stepPosition('groups', 'REAL')).toEqual({ current: 4, total: 4 })
    expect(stepPosition('groups', 'ALIAS')).toEqual({ current: 3, total: 4 })
  })

  it('gives the next step, and null at the end', () => {
    expect(nextStep('questions', 'REAL')).toBe('people')
    expect(nextStep('people', 'REAL')).toBe('groups')
    expect(nextStep('groups', 'REAL')).toBeNull()
    expect(nextStep('groups', 'ALIAS')).toBe('people')
  })
})
