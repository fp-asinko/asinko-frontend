import { beforeEach, describe, expect, it, vi } from 'vitest'
import { POLLS } from '@/mocks/fixtures/polls'
import { MOCK_ROUTES } from '@/mocks/handlers'
import type { MockRoute } from '@/mocks/types'
import { getPoll } from './poll-api'

// The real client against the mock routes; a route left out reaches a fetch that always fails.
const state = vi.hoisted(() => ({
  routes: [] as readonly MockRoute[],
  calls: 0,
  viewer: { id: 'viewer', username: 'demo' } as { id: string; username: string } | null,
}))
vi.mock('@/lib/session', () => ({ getViewer: async () => state.viewer }))
vi.mock('@/lib/api', async () => {
  const { createApiClient } = await import('@/lib/api/create-client')
  const { invalidInput } = await import('@/lib/api/errors')
  return {
    invalidInput,
    apiRequest: (request: Parameters<ReturnType<typeof createApiClient>>[0]) => {
      state.calls++
      return createApiClient({
        baseUrl: 'http://mock',
        fetch: () => Promise.reject(new Error('offline')),
        mocks: state.routes,
      })(request)
    },
  }
})

describe('getPoll (specs/poll-create PL-17, PL-19)', () => {
  beforeEach(() => {
    state.routes = MOCK_ROUTES
    state.calls = 0
    state.viewer = { id: 'viewer', username: 'demo' }
  })

  it('maps the poll of its page, its options in order with their descriptions', async () => {
    const poll = POLLS.find((each) => each.options.some((option) => option.description))!
    const result = await getPoll(poll.id)
    expect(result).toMatchObject({
      ok: true,
      data: { kind: 'poll', id: poll.id, question: poll.question },
    })
    if (!result.ok) return
    const sorted = [...poll.options].sort((a, b) => a.position - b.position)
    expect(result.data.options.map((option) => option.id)).toEqual(
      sorted.map((option) => option.id),
    )
    expect(result.data.options.some((option) => option.description)).toBe(true)
  })

  it('checks the id before the network, and passes a missing one as NOT_FOUND', async () => {
    expect(await getPoll('not-a-uuid')).toMatchObject({ ok: false, code: 'INVALID' })
    expect(await getPoll('../theses')).toMatchObject({ ok: false, code: 'INVALID' })
    expect(state.calls).toBe(0)
    expect(await getPoll('00000000-0000-4000-8000-0000000000ff')).toMatchObject({
      ok: false,
      code: 'NOT_FOUND',
    })
  })

  it('fails as VALIDATION, not with the raw answer, when the backend breaks the contract', async () => {
    const id = POLLS[0]!.id
    const route = MOCK_ROUTES.find((each) => each.path === '/api/v1/polls/:id')!
    state.routes = [{ ...route, handler: () => ({ status: 200, body: { id, question: 42 } }) }]
    expect(await getPoll(id)).toMatchObject({ ok: false, kind: 'unexpected', code: 'VALIDATION' })
  })

  it('reads membership only with a session: a guest sees Join, never a guessed state', async () => {
    const id = POLLS[0]!.id
    const signedIn = await getPoll(id)
    if (!signedIn.ok) throw new Error('expected the poll')
    expect(typeof signedIn.data.community?.viewerIsMember).toBe('boolean')
    state.viewer = null
    const guest = await getPoll(id)
    expect(guest).toMatchObject({ ok: true, data: { community: { viewerIsMember: null } } })
  })
})
