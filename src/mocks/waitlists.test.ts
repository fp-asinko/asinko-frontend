// @vitest-environment node
import { beforeEach, describe, expect, it } from 'vitest'
import { DEMO_USER } from './demo-user'
import { joinWaitlist, resetWaitlists, waitlistStatus } from './waitlists'

const me = DEMO_USER.id

describe('waitlists mock (P-070, specs/season-tokens-banner)', () => {
  beforeEach(() => resetWaitlists())

  it('starts with the demo user off the list, and the PUT puts them on it', () => {
    expect(waitlistStatus('season-tokens', me)).toEqual({ status: 200, body: { joined: false } })
    expect(joinWaitlist('season-tokens', { userId: me })).toEqual({
      status: 200,
      body: { joined: true },
    })
    expect(waitlistStatus('season-tokens', me)).toEqual({ status: 200, body: { joined: true } })
  })

  it('takes joining twice as the same answer (idempotent)', () => {
    joinWaitlist('season-tokens', { userId: me })
    expect(joinWaitlist('season-tokens', { userId: me })).toEqual({
      status: 200,
      body: { joined: true },
    })
  })

  it('refuses a userId that is not a uuid with 422 and an unknown list with 404', () => {
    expect(waitlistStatus('season-tokens', 'nope')).toMatchObject({ status: 422 })
    expect(joinWaitlist('season-tokens', {})).toMatchObject({ status: 422 })
    expect(joinWaitlist('season-tokens', null)).toMatchObject({ status: 422 })
    expect(waitlistStatus('creators', me)).toMatchObject({ status: 404 })
  })
})
