import { afterEach, describe, expect, it } from 'vitest'
import { BETA_WELCOME_COOKIE, writeBetaWelcomeSeen } from './beta-welcome'

afterEach(() => {
  document.cookie = `${BETA_WELCOME_COOKIE}=; max-age=0; path=/`
})

describe('writeBetaWelcomeSeen (specs/beta BT-08)', () => {
  it('remembers the welcome in a cookie', () => {
    expect(document.cookie).not.toContain(BETA_WELCOME_COOKIE)
    writeBetaWelcomeSeen()
    expect(document.cookie).toContain(`${BETA_WELCOME_COOKIE}=1`)
  })
})
