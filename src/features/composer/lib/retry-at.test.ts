// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { retryAtOf } from './retry-at'

describe('retryAtOf (P-042, BB-09)', () => {
  it('reads retryAfter as a date or as seconds, and nothing else', () => {
    const now = Date.parse('2026-11-26T12:00:00.000Z')
    expect(retryAtOf('2026-11-27T10:30:00.000Z', now)).toBe('2026-11-27T10:30:00.000Z')
    expect(retryAtOf('90', now)).toBe('2026-11-26T12:01:30.000Z')
    expect(retryAtOf('soon', now)).toBeUndefined()
    expect(retryAtOf(undefined, now)).toBeUndefined()
  })
})
