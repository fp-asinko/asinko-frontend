// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { FOUNDERS, withFounder } from './founders'

describe('founders (P-071, specs/founder-badge FB-02)', () => {
  const founder = FOUNDERS[0]!

  it('marks a profile of the list as a founder and keeps the rest of it', () => {
    const response = withFounder({ status: 200, body: { username: founder, bio: 'Hi' } })
    expect(response.body).toEqual({ username: founder, bio: 'Hi', isFounder: true })
  })

  it('leaves anyone else as the backend sent it', () => {
    const response = { status: 200, body: { username: 'someone-else' } }
    expect(withFounder(response)).toBe(response)
  })

  it('does not touch an error', () => {
    const response = { status: 404, body: { error: { code: 'NOT_FOUND', message: '' } } }
    expect(withFounder(response)).toBe(response)
  })
})
