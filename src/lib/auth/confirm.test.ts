import { describe, expect, it } from 'vitest'
import { confirmRedirect, keptConfirm, serializeConfirm } from './confirm'

describe('the confirmation link (specs/launch-0104 design.md § 3)', () => {
  it('comes back to /auth/confirm with where the welcome step ends', () => {
    expect(confirmRedirect('https://beta.asinko.com', '/es/hub/macro?sort=new', 'profile')).toBe(
      'https://beta.asinko.com/auth/confirm?next=%2Fes%2Fhub%2Fmacro%3Fsort%3Dnew&landing=profile',
    )
    expect(confirmRedirect('https://beta.asinko.com', '//evil.example', 'page')).toBe(
      'https://beta.asinko.com/auth/confirm?next=%2F&landing=page',
    )
  })

  it('reads back what it kept, and checks it again: the cookie comes from the browser', () => {
    const kept = { token: 'abc123def456', next: '/en', landing: 'page' } as const
    expect(keptConfirm(serializeConfirm(kept))).toEqual(kept)
    expect(keptConfirm(undefined)).toBeNull()
    expect(keptConfirm('not json')).toBeNull()
    expect(keptConfirm(JSON.stringify({ ...kept, token: 'bad<token' }))).toBeNull()
    expect(
      keptConfirm(JSON.stringify({ token: 'abc123def456', next: '//evil.example', landing: 'x' })),
    ).toEqual({ token: 'abc123def456', next: '/', landing: 'page' })
  })
})
