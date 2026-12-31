import { beforeEach, describe, expect, it, vi } from 'vitest'
import { assetBySymbol } from '@/mocks/fixtures/assets'
import { MOCK_ROUTES } from '@/mocks/handlers'
import type { MockRoute } from '@/mocks/types'
import { lookupAsset, previewSearch, searchAll, searchHits, toGroupHit } from './search-api'

// The real client against the mock routes; a route left out reaches a fetch that always fails.
const state = vi.hoisted(() => ({ routes: [] as readonly MockRoute[], dropped: [] as number[] }))

vi.mock('@/lib/api', async () => {
  const { createApiClient } = await import('@/lib/api/create-client')
  const { invalidInput } = await import('@/lib/api/errors')
  const { keepValidItems } = await import('@/lib/api/helpers')
  return {
    invalidInput,
    keepValidItems: (items: unknown[], schema: Parameters<typeof keepValidItems>[1]) =>
      keepValidItems(items, schema, (count) => state.dropped.push(count)),
    apiRequest: (request: Parameters<ReturnType<typeof createApiClient>>[0]) =>
      createApiClient({
        baseUrl: 'http://mock',
        fetch: () => Promise.reject(new Error('offline')),
        mocks: state.routes,
      })(request),
  }
})

function answering(path: string, response: { status: number; body: unknown }) {
  return MOCK_ROUTES.map((route) =>
    route.path === path && route.method === 'GET' ? { ...route, handler: () => response } : route,
  )
}

/** The route answers its list plus a deleted account (P-076, specs/backend-answer-1230 BR-03). */
function withDeleted(path: string, key: string): readonly MockRoute[] {
  return MOCK_ROUTES.map((route) =>
    route.path === path && route.method === 'GET'
      ? {
          ...route,
          handler: async (context) => {
            const response = await route.handler(context)
            const body = response.body as Record<string, Record<string, unknown>[]>
            const list = body[key]!
            return {
              ...response,
              body: {
                ...body,
                [key]: [
                  ...list,
                  { ...list[0], id: DELETED_ID, username: 'del_7f3a2c91', deleted: true },
                ],
              },
            }
          },
        }
      : route,
  )
}
const DELETED_ID = '00000000-0000-4000-8000-0000000000d1'

beforeEach(() => {
  state.routes = MOCK_ROUTES
  state.dropped = []
})

describe('previewSearch (specs/search SR-06, SR-09)', () => {
  it('answers three of each kind, mapped for the UI', async () => {
    const result = await previewSearch('b', null)
    if (!result.ok) throw new Error('expected ok')
    for (const list of Object.values(result.data)) expect(list.length).toBeLessThanOrEqual(3)
    const btc = result.data.assets.find((each) => each.symbol === 'BTC')
    expect(btc).toMatchObject({ kind: 'asset', name: 'Bitcoin', href: '/asset/BTC' })
    expect(btc).not.toHaveProperty('sentiment')
  })

  it('answers up to eight of the kind of the prefix', async () => {
    const result = await previewSearch('de', 'community')
    if (!result.ok) throw new Error('expected ok')
    expect(result.data.assets).toEqual([])
    expect(result.data.groups.length).toBeLessThanOrEqual(8)
    expect(result.data.groups[0]).toMatchObject({
      kind: 'group',
      href: expect.stringMatching(/^\/hub\//),
    })
  })

  it('maps people with their visible name and accuracy', async () => {
    const result = await previewSearch('maria', 'user')
    if (!result.ok) throw new Error('expected ok')
    expect(result.data.users[0]).toMatchObject({
      username: 'maria',
      displayName: 'María Ruiz',
      href: '/user/maria',
    })
  })

  it('leaves out a deleted account (specs/backend-answer-1230 BR-03)', async () => {
    state.routes = withDeleted('/api/v1/search', 'users')
    const result = await previewSearch('maria', 'user')
    if (!result.ok) throw new Error('expected ok')
    expect(result.data.users.map((each) => each.username)).toEqual(['maria'])
  })

  it('asks nothing for an empty or invalid text', async () => {
    state.routes = []
    expect(await previewSearch('  ', null)).toEqual({
      ok: true,
      data: { assets: [], groups: [], users: [] },
    })
    expect(await previewSearch('x'.repeat(101), null)).toMatchObject({ ok: false })
    expect(await previewSearch('a\u0000b', null)).toMatchObject({ ok: false })
  })

  it('drops a malformed item and keeps the rest', async () => {
    const btc = assetBySymbol('BTC')
    state.routes = answering('/api/v1/search', {
      status: 200,
      body: {
        assets: [btc, { symbol: 1 }],
        communities: [],
        users: [],
        content: [],
        nextCursor: null,
      },
    })
    const result = await previewSearch('btc', null)
    expect(result).toMatchObject({ ok: true, data: { assets: [{ symbol: 'BTC' }] } })
    expect(state.dropped).toEqual([1])
  })

  it('never shows an image from an unknown host', async () => {
    state.routes = answering('/api/v1/search', {
      status: 200,
      body: {
        assets: [{ ...assetBySymbol('BTC'), logoUrl: 'https://evil.example/x.png' }],
        communities: [],
        users: [],
        content: [],
        nextCursor: null,
      },
    })
    const result = await previewSearch('btc', null)
    expect(result).toMatchObject({ ok: true, data: { assets: [{ logoUrl: null }] } })
  })

  it('comes back as a failure when the backend is down', async () => {
    state.routes = []
    expect(await previewSearch('btc', null)).toMatchObject({ ok: false, kind: 'unexpected' })
  })
})

describe('searchAll and searchHits (SR-18)', () => {
  it('answers three of each and the raw content for All', async () => {
    const result = await searchAll('whales')
    if (!result.ok) throw new Error('expected ok')
    expect(result.data.assets.length).toBeLessThanOrEqual(3)
    expect(result.data.content.length).toBeGreaterThan(0)
  })

  it('answers a page of one tab with its cursor', async () => {
    const result = await searchHits('assets', 'b')
    if (!result.ok) throw new Error('expected ok')
    expect(result.data.assets.length).toBeGreaterThan(0)
    expect(result.data.groups).toEqual([])
    expect(result.data).toHaveProperty('nextCursor')
  })

  it('never sends an odd cursor', async () => {
    state.routes = []
    expect(await searchHits('users', 'a', 'x y')).toMatchObject({ ok: false, kind: 'expected' })
  })
})

describe('toGroupHit (specs/search-groups R-04, R-07)', () => {
  const raw = {
    id: '6f1c1d2e-3b4a-4c5d-8e9f-0a1b2c3d4e5f',
    slug: 'defi',
    name: 'DeFi',
    type: 'SYSTEM_CATEGORY' as const,
    avatarUrl: null,
    memberCount: 12,
    description: null,
    viewerMembership: null,
  }

  it('keeps the description, trimmed', () => {
    expect(toGroupHit({ ...raw, description: '  Yields and risks.\n' }).description).toBe(
      'Yields and risks.',
    )
  })

  it('says null for a blank description or none at all', () => {
    expect(toGroupHit({ ...raw, description: '   ' }).description).toBeNull()
    expect(toGroupHit({ ...raw, description: null }).description).toBeNull()
  })

  it('keeps the membership as the backend says it (P-060)', () => {
    expect(toGroupHit({ ...raw, viewerMembership: 'MEMBER' }).viewerMembership).toBe('MEMBER')
    expect(toGroupHit(raw).viewerMembership).toBeNull()
  })

  it('drops and reports a group without its description or membership (backend-answer-1215 BA-01)', async () => {
    const { description: _description, ...withoutDescription } = raw
    const { viewerMembership: _membership, ...withoutMembership } = raw
    state.routes = answering('/api/v1/search', {
      status: 200,
      body: {
        assets: [],
        communities: [withoutDescription, withoutMembership, { ...raw, slug: 'macro' }],
        users: [],
        content: [],
        nextCursor: null,
      },
    })
    const result = await searchHits('groups', 'defi')
    if (!result.ok) throw new Error('expected ok')
    expect(result.data.groups.map((each) => each.slug)).toEqual(['macro'])
    expect(state.dropped).toEqual([2])
  })

  it('brings the mock its description', async () => {
    const result = await searchHits('groups', 'defi')
    if (!result.ok) throw new Error('expected ok')
    expect(result.data.groups[0]?.description).toMatch(/decentralized finance/)
  })
})

describe('lookupAsset (SR-19)', () => {
  it('finds an asset with its id', async () => {
    const result = await lookupAsset('btc')
    expect(result).toMatchObject({
      ok: true,
      data: { kind: 'found', id: assetBySymbol('BTC')!.id, asset: { symbol: 'BTC' } },
    })
  })

  it('answers a missing symbol as missing', async () => {
    expect(await lookupAsset('NOPE')).toEqual({ ok: true, data: { kind: 'missing' } })
  })

  it('lists the markets of an ambiguous symbol', async () => {
    const btc = assetBySymbol('BTC')!
    state.routes = MOCK_ROUTES.map((route) =>
      route.path === '/api/v1/assets/:symbol'
        ? {
            ...route,
            handler: () => ({
              status: 422,
              body: { error: { code: 'AMBIGUOUS_SYMBOL', message: 'mock' } },
            }),
          }
        : route.path === '/api/v1/search'
          ? {
              ...route,
              handler: () => ({
                status: 200,
                body: {
                  assets: [btc, { ...btc, id: crypto.randomUUID(), exchange: 'XNAS' }],
                  communities: [],
                  users: [],
                  content: [],
                  nextCursor: null,
                },
              }),
            }
          : route,
    )
    const result = await lookupAsset('BTC')
    if (!result.ok || result.data.kind !== 'ambiguous') throw new Error('expected ambiguous')
    expect(result.data.markets.map((each) => each.exchange)).toEqual([btc.exchange, 'XNAS'])
  })
})
