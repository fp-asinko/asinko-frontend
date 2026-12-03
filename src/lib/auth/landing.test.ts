// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { parseLanding } from './landing'

describe('parseLanding (specs/signup-landing SL-05)', () => {
  it('takes only profile; anything else goes back to the page', () => {
    expect(parseLanding('profile')).toBe('profile')
    for (const other of ['page', '1', '', null, undefined, 'PROFILE', '/en/user/x']) {
      expect(parseLanding(other)).toBe('page')
    }
  })
})
