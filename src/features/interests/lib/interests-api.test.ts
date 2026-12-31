import { beforeEach, describe, expect, it, vi } from 'vitest'
import { DEMO_USER } from '@/mocks/demo-user'
import { MOCK_ROUTES } from '@/mocks/handlers'
import type { MockRoute } from '@/mocks/types'
import { getInterests } from './interests-api'

// The real client against the mock routes; a route left out reaches a fetch that always fails.
const state = vi.hoisted(() => ({ routes: [] as readonly MockRoute[] }))

vi.mock('@/lib/api', async () => {
  const { createApiClient } = await import('@/lib/api/create-client')
  const { paginatedSchema } = await import('@/lib/api/schemas')
  const { keepValidItems } = await import('@/lib/api/helpers')
  const failingFetch = () => Promise.reject(new Error('offline'))
  return {
    paginatedSchema,
    keepValidItems: (items: unknown[], schema: Parameters<typeof keepValidItems>[1]) =>
      keepValidItems(items, schema, () => {}),
    apiRequest: (request: Parameters<ReturnType<typeof createApiClient>>[0]) =>
      createApiClient({ baseUrl: 'http://mock', fetch: failingFetch, mocks: state.routes })(
        request,
      ),
  }
})

const viewer = { id: DEMO_USER.id, username: DEMO_USER.username }

function without(...paths: string[]) {
  return MOCK_ROUTES.filter((route) => !paths.includes(route.path))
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

describe('getInterests', () => {
  beforeEach(() => {
    state.routes = MOCK_ROUTES
  })

  it('builds every section from the mocked API', async () => {
    const interests = await getInterests(viewer)

    expect(interests.signedIn).toBe(true)
    expect(interests.assets).toMatchObject({ ok: true })
    expect(interests.assets.ok && interests.assets.data.map((row) => row.symbol)).toEqual(
      expect.arrayContaining(['BTC', 'ETH', 'SOL']),
    )
    expect(interests.people.ok && interests.people.data.map((p) => p.username)).toEqual(
      expect.arrayContaining(['maria', 'federico', 'jeppe']),
    )
    expect(interests.groups.ok && interests.groups.data[0]).toMatchObject({
      slug: 'trading-on-chain',
      isModerator: true,
    })
    expect(interests.suggested.ok && interests.suggested.data.length).toBeLessThanOrEqual(3)
  })

  it('leaves out a deleted account from the people (specs/backend-answer-1230 BR-03)', async () => {
    state.routes = withDeleted('/api/v1/users/:userId/following', 'items')
    const interests = await getInterests(viewer)
    expect(interests.people.ok && interests.people.data.map((p) => p.username)).not.toContain(
      'del_7f3a2c91',
    )
  })

  it('carries the logo and class of each asset, and keeps one without a price (SA-03, SA-07)', async () => {
    const interests = await getInterests(viewer)
    const rows = interests.assets.ok ? interests.assets.data : []

    expect(rows.find((row) => row.symbol === 'BTC')).toMatchObject({
      logoUrl: null,
      assetClass: 'CRYPTO',
    })
    expect(rows.length).toBeGreaterThan(0)
  })

  it('fails only the people section when following is down (H-19)', async () => {
    state.routes = without('/api/v1/users/:userId/following')
    const interests = await getInterests(viewer)

    expect(interests.people).toEqual({ ok: false })
    expect(interests.groups.ok).toBe(true)
    expect(interests.assets.ok).toBe(true)
  })

  it('fails the viewer’s community sections when communities are down, not Suggested', async () => {
    state.routes = without('/api/v1/communities')
    const interests = await getInterests(viewer)

    expect(interests.assets).toEqual({ ok: false })
    expect(interests.groups).toEqual({ ok: false })
    // With a session, Suggested comes from the onboarding's (P-052).
    expect(interests.suggested.ok).toBe(true)
    expect(interests.people.ok).toBe(true)
  })

  it('fails the assets section when their prices cannot be read (P-053)', async () => {
    state.routes = without('/api/v1/assets')
    const interests = await getInterests(viewer)

    expect(interests.assets).toEqual({ ok: false })
    expect(interests.groups.ok).toBe(true)
  })

  it('without a viewer, shows only suggestions: mine=true needs a session', async () => {
    const interests = await getInterests(null)
    expect(interests.people).toEqual({ ok: true, data: [] })
    expect(interests.assets).toEqual({ ok: true, data: [] })
    expect(interests.groups).toEqual({ ok: true, data: [] })
    expect(interests.signedIn).toBe(false)
    // The mocks mark the demo user's memberships, so only the two others remain here; the
    // guest limit of 8 is tested in mappers.test.ts.
    expect(interests.suggested.ok && interests.suggested.data.length).toBe(2)
  })

  it('keeps the suggestions when only the viewer communities fail', async () => {
    state.routes = MOCK_ROUTES.map((route) =>
      route.path === '/api/v1/communities'
        ? {
            ...route,
            handler: (context) =>
              context.query.mine === 'true'
                ? { status: 401, body: { error: { code: 'UNAUTHENTICATED' } } }
                : route.handler(context),
          }
        : route,
    )
    const interests = await getInterests(viewer)
    expect(interests.groups).toEqual({ ok: false })
    expect(interests.suggested.ok).toBe(true)
  })

  describe('a request per section (specs/backend-answer-1125 BB-14 to BB-16)', () => {
    const requests: { path: string; query: Record<string, string> }[] = []

    /** Every route as it is, writing down what was asked. */
    function recording() {
      requests.length = 0
      state.routes = MOCK_ROUTES.map((route) => ({
        ...route,
        handler: (context) => {
          requests.push({ path: route.path, query: context.query })
          return route.handler(context)
        },
      }))
    }

    it('asks groups and assets apart, by type, and every price in one request', async () => {
      recording()
      const interests = await getInterests(viewer)
      const mine = requests.filter((each) => each.query.mine === 'true')
      expect(mine.map((each) => each.query.type).toSorted()).toEqual([
        'SYSTEM_ASSET',
        'SYSTEM_GEO,SYSTEM_CATEGORY,USER_PUBLIC',
      ])
      expect(mine.every((each) => each.query.cursor === undefined)).toBe(true)
      const prices = requests.filter((each) => each.path === '/api/v1/assets')
      expect(prices).toHaveLength(1)
      expect(prices[0]!.query.symbols?.split(',')).toEqual(expect.arrayContaining(['BTC', 'ETH']))
      expect(requests.some((each) => each.path === '/api/v1/assets/:symbol')).toBe(false)
      expect(interests.assets.ok && interests.assets.data[0]?.price).not.toBeUndefined()
    })

    it('takes Suggested from the onboarding with a session, and by members without one (P-052)', async () => {
      recording()
      await getInterests(viewer)
      expect(
        requests.find((each) => each.path === '/api/v1/onboarding/suggestions')?.query,
      ).toEqual({ communities: '8', users: '0' })

      recording()
      await getInterests(null)
      expect(requests).toEqual([
        {
          path: '/api/v1/communities',
          query: { sort: 'members', type: 'SYSTEM_ASSET,SYSTEM_GEO,SYSTEM_CATEGORY,USER_PUBLIC' },
        },
      ])
    })

    it('puts the people the viewer marked first, as the backend says (P-051)', async () => {
      const interests = await getInterests(viewer)
      const people = interests.people.ok ? interests.people.data : []
      const firstOther = people.findIndex((each) => !each.favorite)
      expect(people.slice(firstOther).some((each) => each.favorite)).toBe(false)
    })
  })

  describe('sample assets (development only)', () => {
    // A fresh test account: member of no asset community.
    function withoutAssetMemberships() {
      state.routes = MOCK_ROUTES.map((route) =>
        route.path === '/api/v1/communities'
          ? {
              ...route,
              handler: async (context) => {
                const response = await route.handler(context)
                if (context.query.mine !== 'true') return response
                const body = response.body as { items: { type: string }[]; nextCursor: null }
                return {
                  ...response,
                  body: { ...body, items: body.items.filter((c) => c.type !== 'SYSTEM_ASSET') },
                }
              },
            }
          : route,
      )
    }

    it('shows the sample assets when the account follows none', async () => {
      withoutAssetMemberships()
      const interests = await getInterests(viewer, { sampleAssets: ['BTC', 'ETH'] })
      expect(interests.assets.ok && interests.assets.data.map((row) => row.symbol)).toEqual([
        'BTC',
        'ETH',
      ])
      // Not the account's: a favorite would fail with NOT_MEMBER (2026-12-08).
      expect(interests.assets.ok && interests.assets.data.every((row) => !row.canFavorite)).toBe(
        true,
      )
    })

    it('without sample assets, the section stays empty', async () => {
      withoutAssetMemberships()
      expect((await getInterests(viewer)).assets).toEqual({ ok: true, data: [] })
    })

    it('never replaces the assets the account does follow', async () => {
      const interests = await getInterests(viewer, { sampleAssets: ['XRP'] })
      expect(interests.assets.ok && interests.assets.data.map((row) => row.symbol)).toEqual(
        expect.arrayContaining(['BTC', 'ETH', 'SOL']),
      )
    })

    it('never shows them without a session', async () => {
      expect((await getInterests(null, { sampleAssets: ['BTC'] })).assets).toEqual({
        ok: true,
        data: [],
      })
    })
  })
})
