// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { messagesErrorKey } from './error-text'

describe('messagesErrorKey', () => {
  it('maps the codes the window explains to its own texts', () => {
    expect(messagesErrorKey('api.errors.BLOCKED')).toBe('errors.BLOCKED')
    expect(messagesErrorKey('api.errors.RATE_LIMITED')).toBe('errors.RATE_LIMITED')
  })

  it('falls back to a generic text', () => {
    expect(messagesErrorKey('api.errors.UNAVAILABLE')).toBe('errors.generic')
    expect(messagesErrorKey('directMessages.composer.empty')).toBe('errors.generic')
  })
})
