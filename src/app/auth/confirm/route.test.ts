// @vitest-environment node
import { NextRequest } from 'next/server'
import { describe, expect, it, vi } from 'vitest'
import { CONFIRM_COOKIE, keptConfirm } from '@/lib/auth/confirm'
import { GET } from './route'

vi.mock('@/lib/auth/session', () => ({ secureCookies: () => true }))

const open = (query: string) => GET(new NextRequest(`https://asinko.app/auth/confirm?${query}`))

describe('/auth/confirm (specs/launch-0104 LA-41, design.md § 3.3)', () => {
  it('keeps the token in an HttpOnly cookie and goes back to the page, without it, to confirm', () => {
    const response = open(
      'next=%2Fes%2Fhub%2Fmacro&landing=profile&token_hash=abc123def456&type=signup',
    )
    const location = response.headers.get('location') ?? ''
    expect(location).toBe('https://asinko.app/es/hub/macro?confirm=1')
    expect(location).not.toContain('abc123def456')

    const cookie = response.cookies.get(CONFIRM_COOKIE)
    expect(keptConfirm(cookie?.value)).toEqual({
      token: 'abc123def456',
      next: '/es/hub/macro',
      landing: 'profile',
    })
    expect(cookie).toMatchObject({ httpOnly: true, sameSite: 'lax', secure: true, path: '/' })
    expect(cookie?.maxAge).toBe(3600)
  })

  it('takes the simulated token, which carries the email (design.md § 3.4)', () => {
    const response = open(
      'token_hash=mock-confirm%3Aconfirm-ana%40asinko.dev&type=signup&next=%2Fen',
    )
    expect(keptConfirm(response.cookies.get(CONFIRM_COOKIE)?.value)).toMatchObject({
      token: 'mock-confirm:confirm-ana@asinko.dev',
      landing: 'page',
    })
  })

  it('opens the step without a token when the link is not a confirmation link (LA-43)', () => {
    for (const query of [
      'next=%2Fen&token_hash=bad%3Ctoken&type=signup',
      'next=%2Fen&token_hash=abc123def456&type=recovery',
    ]) {
      const response = open(query)
      expect(response.headers.get('location')).toBe('https://asinko.app/en?confirm=1')
      expect(response.cookies.get(CONFIRM_COOKIE)?.value).toBeFalsy()
    }
  })

  it('drops a next that leaves the site, back to the Home in the default language', () => {
    const response = open('next=https%3A%2F%2Fevil.example&token_hash=abc123def456&type=signup')
    expect(response.headers.get('location')).toBe('https://asinko.app/?confirm=1')
  })
})
