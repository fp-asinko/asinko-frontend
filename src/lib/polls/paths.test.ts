// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { pollPath } from './paths'

describe('pollPath (specs/poll-create PL-17)', () => {
  it('is /poll/{id}, without the locale', () => {
    expect(pollPath('00000000-0000-4000-8000-000000005001')).toBe(
      '/poll/00000000-0000-4000-8000-000000005001',
    )
  })

  it('encodes the id: a slash or a query never changes the route', () => {
    expect(pollPath('a/../b?x#y')).toBe('/poll/a%2F..%2Fb%3Fx%23y')
  })
})
