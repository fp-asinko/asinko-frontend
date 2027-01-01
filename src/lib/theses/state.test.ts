// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { presentedThesisState } from './state'

const DEADLINE = '2026-12-01T00:00:00.000Z'
const AT = Date.parse(DEADLINE)

describe('presentedThesisState (specs/thesis-resolution-vote RV-01)', () => {
  it('keeps an open thesis open before and at its deadline', () => {
    expect(presentedThesisState('OPEN', DEADLINE, AT - 1)).toBe('open')
    expect(presentedThesisState('OPEN', DEADLINE, AT)).toBe('open')
  })

  it('shows an open thesis past its deadline as expired, waiting for its result', () => {
    expect(presentedThesisState('OPEN', DEADLINE, AT + 1)).toBe('expired')
  })

  it('leaves every other state as the backend says it', () => {
    for (const state of ['CORRECT', 'INCORRECT', 'EXPIRED', 'DISPUTED', 'CANCELLED']) {
      expect(presentedThesisState(state, DEADLINE, AT + 1)).toBe(state.toLowerCase())
      expect(presentedThesisState(state, DEADLINE, AT - 1)).toBe(state.toLowerCase())
    }
  })
})
