import { describe, expect, it } from 'vitest'
import { stubNavigator } from './stub-navigator'

describe('stubNavigator', () => {
  it('adds a method to the real navigator, keeping its getters', () => {
    const share = () => Promise.resolve()
    stubNavigator({ share })
    expect((navigator as Navigator & { share?: unknown }).share).toBe(share)
    expect(typeof navigator.userAgent).toBe('string')
    expect(typeof navigator.platform).toBe('string')
  })

  it('takes it away when the previous test ended', () => {
    expect(Object.hasOwn(navigator, 'share')).toBe(false)
  })
})
