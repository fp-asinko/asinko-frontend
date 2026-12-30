// @vitest-environment node
import { NextRequest } from 'next/server'
import { beforeEach, describe, expect, it, vi } from 'vitest'

const deps = vi.hoisted(() => ({
  env: { NEXT_PUBLIC_GOOGLE_LOGIN: 'on' as 'on' | 'off' },
  startGoogle: vi.fn(),
}))
vi.mock('@/env', () => ({ env: deps.env }))
vi.mock('@/lib/auth/session', () => ({ secureCookies: () => true }))
vi.mock('@/lib/auth/supabase', () => ({ supabaseAuth: {} }))
vi.mock('@/lib/auth/google', () => ({
  OAUTH_COOKIE: 'asinko-oauth',
  OAUTH_MAX_AGE: 600,
  startGoogle: deps.startGoogle,
}))

const { GET } = await import('./route')
const open = () => GET(new NextRequest('https://asinko.app/auth/google?next=%2Fen&landing=page'))

describe('/auth/google (specs/auth AU-10, specs/launch-0104 LA-51)', () => {
  beforeEach(() => {
    deps.env.NEXT_PUBLIC_GOOGLE_LOGIN = 'on'
    deps.startGoogle.mockResolvedValue({
      url: 'https://project.supabase.co/authorize',
      cookie: 'v',
    })
  })

  it('sends to Supabase, keeping the verifier', async () => {
    const response = await open()
    expect(response.headers.get('location')).toBe('https://project.supabase.co/authorize')
    expect(response.cookies.get('asinko-oauth')?.value).toBe('v')
  })

  it('is a 404 while Google is turned off', async () => {
    deps.env.NEXT_PUBLIC_GOOGLE_LOGIN = 'off'
    const response = await open()
    expect(response.status).toBe(404)
    expect(deps.startGoogle).not.toHaveBeenCalled()
  })
})
