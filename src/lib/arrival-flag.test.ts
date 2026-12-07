import { afterEach, describe, expect, it } from 'vitest'
import { takeArrivalFlag } from './arrival-flag'

afterEach(() => window.history.replaceState(null, '', '/'))

describe('takeArrivalFlag (specs/profile-menu § 4)', () => {
  it('answers a ?name=1 once, taking it out and keeping the rest', () => {
    window.history.replaceState(null, '', '/en/user/maria?tab=theses&edit=1#top')
    expect(takeArrivalFlag('edit')).toBe(true)
    expect(window.location.pathname + window.location.search + window.location.hash).toBe(
      '/en/user/maria?tab=theses#top',
    )
    expect(takeArrivalFlag('edit')).toBe(false)
  })

  it('ignores any other value', () => {
    window.history.replaceState(null, '', '/en/submit?drafts=yes')
    expect(takeArrivalFlag('drafts')).toBe(false)
    expect(window.location.search).toBe('?drafts=yes')
  })
})
