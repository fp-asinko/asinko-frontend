import { describe, expect, it } from 'vitest'
import { googleLoginEnabled } from './google-login'

describe('googleLoginEnabled (specs/launch-0104 LA-50)', () => {
  it('is on unless it is turned off', () => {
    expect(googleLoginEnabled(undefined)).toBe(true)
    expect(googleLoginEnabled('on')).toBe(true)
    expect(googleLoginEnabled('off')).toBe(false)
  })
})
