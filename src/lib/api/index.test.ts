// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { z } from 'zod'

// The app's client as built in index.ts (specs/rate-limit-ip § 7): with @/env, the session,
// next/headers and Sentry mocked at the edge, and a fake fetch.

const KEY = 'k'.repeat(32)
const IP = '203.0.113.7'

const state = vi.hoisted(() => ({
  env: {
    API_BASE_URL: 'https://api.test',
    API_MOCKS: 'off' as 'off' | 'missing' | 'all',
    API_TIMEOUT_MS: 10_000,
    API_FRONT_KEY: undefined as string | undefined,
  },
  token: null as string | null,
  forwardedFor: null as string | null,
}))
const captureException = vi.hoisted(() => vi.fn())

vi.mock('@/env', () => ({ env: state.env }))
vi.mock('@/lib/session', () => ({ getAccessToken: async () => state.token }))
vi.mock('next/headers', () => ({
  headers: async () =>
    new Headers(state.forwardedFor ? { 'x-forwarded-for': state.forwardedFor } : {}),
}))
vi.mock('@sentry/nextjs', () => ({ captureException, captureMessage: vi.fn() }))
vi.mock('@/mocks/handlers', () => ({
  MOCK_EXTENSIONS: [],
  MOCK_ROUTES: [
    {
      method: 'GET',
      path: '/api/v1/interests',
      kind: 'contract',
      implemented: true,
      schema: z.unknown(),
      example: {},
      handler: () => ({ status: 200, body: { items: [] } }),
    },
  ],
}))

const fetchMock = vi.fn()

/** index.ts reads the env when it is imported: a fresh module per case. */
async function client() {
  vi.resetModules()
  return (await import('./index')).apiRequest
}

const interests = { method: 'GET', path: '/api/v1/interests', schema: z.unknown() } as const

function sentHeaders(): Record<string, string> {
  return fetchMock.mock.calls[0]![1].headers
}

beforeEach(() => {
  fetchMock.mockResolvedValue(new Response(JSON.stringify({ items: [] }), { status: 200 }))
  vi.stubGlobal('fetch', fetchMock)
  Object.assign(state.env, { API_MOCKS: 'off', API_FRONT_KEY: KEY })
  state.token = null
  state.forwardedFor = `${IP}, 10.0.0.1`
})

afterEach(() => {
  vi.unstubAllGlobals()
  fetchMock.mockReset()
  captureException.mockReset()
})

describe('apiRequest headers (specs/rate-limit-ip)', () => {
  it('sends the key and the visitor IP without a session (RL-01)', async () => {
    await (
      await client()
    )(interests)
    expect(sentHeaders()).toMatchObject({
      'X-Asinko-Front-Key': KEY,
      'X-Asinko-Client-IP': IP,
    })
    expect(sentHeaders()).not.toHaveProperty('Authorization')
  })

  it('sends them with a session too, next to the Bearer (RL-01)', async () => {
    state.token = 'session-token'
    await (
      await client()
    )(interests)
    expect(sentHeaders()).toMatchObject({
      Authorization: 'Bearer session-token',
      'X-Asinko-Front-Key': KEY,
      'X-Asinko-Client-IP': IP,
    })
  })

  it('sends neither without the key, and the key alone without an IP (RL-02)', async () => {
    state.env.API_FRONT_KEY = undefined
    await (
      await client()
    )(interests)
    expect(Object.keys(sentHeaders())).not.toContain('X-Asinko-Client-IP')
    expect(Object.keys(sentHeaders())).not.toContain('X-Asinko-Front-Key')

    fetchMock.mockClear()
    state.env.API_FRONT_KEY = KEY
    state.forwardedFor = 'not-an-ip'
    await (
      await client()
    )(interests)
    expect(sentHeaders()['X-Asinko-Front-Key']).toBe(KEY)
    expect(Object.keys(sentHeaders())).not.toContain('X-Asinko-Client-IP')
  })

  it('never reaches the network for a mocked route (RL-04)', async () => {
    state.env.API_MOCKS = 'all'
    const result = await (await client())(interests)
    expect(result.ok).toBe(true)
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('reports an unexpected failure without the key or the IP (RL-06)', async () => {
    fetchMock.mockResolvedValue(new Response('{}', { status: 503 }))
    await (
      await client()
    )(interests)
    expect(captureException).toHaveBeenCalledTimes(1)
    const reported = JSON.stringify(captureException.mock.calls[0], (_, value) =>
      value instanceof Error ? value.message : value,
    )
    expect(reported).not.toContain(KEY)
    expect(reported).not.toContain(IP)
  })
})
