import { describe, expect, it, vi } from 'vitest'
import { MOCK_ROUTES } from '@/mocks/handlers'
import type { MockRoute } from '@/mocks/types'
import { getMembers, toMemberItem } from './members-api'

const network = vi.hoisted(() => ({ calls: 0, routes: null as readonly MockRoute[] | null }))
vi.mock('@/lib/api', async () => {
  const { createApiClient } = await import('@/lib/api/create-client')
  const { invalidInput } = await import('@/lib/api/errors')
  const { keepValidItems: keepValid } = await import('@/lib/api/helpers')
  return {
    invalidInput,
    keepValidItems: (items: unknown[], schema: never) => keepValid(items, schema, () => {}),
    apiRequest: (request: Parameters<ReturnType<typeof createApiClient>>[0]) => {
      network.calls += 1
      return createApiClient({
        baseUrl: 'http://mock',
        fetch: () => Promise.reject(new Error('offline')),
        mocks: network.routes ?? MOCK_ROUTES,
      })(request)
    },
  }
})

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

describe('getMembers (specs/community-members CM-03, CM-05, CM-09)', () => {
  it("pages #defi's members, 20 at a time, newest first, the viewer's row without a button", async () => {
    const first = await getMembers('defi', 'demo')
    if (!first.ok) throw new Error('expected a page')
    expect(first.data.items).toHaveLength(20)
    expect(first.data.nextCursor).not.toBeNull()
    // The demo viewer joined last: first in the list.
    expect(first.data.items[0]).toMatchObject({ username: 'demo', isSelf: true, followed: null })
    expect(first.data.items[1]).toMatchObject({ isSelf: false, accuracyRate: null })
    expect(typeof first.data.items[1]!.followed).toBe('boolean')

    const second = await getMembers('defi', 'demo', first.data.nextCursor!)
    if (!second.ok) throw new Error('expected a page')
    expect(second.data.items.length).toBeGreaterThan(0)
    expect(second.data.nextCursor).toBeNull()
  })

  it('leaves out a deleted account (specs/backend-answer-1230 BR-03)', async () => {
    network.routes = withDeleted('/api/v1/communities/:slug/members', 'items')
    const page = await getMembers('defi', 'demo')
    network.routes = null
    if (!page.ok) throw new Error('expected a page')
    expect(page.data.items).toHaveLength(20)
    expect(page.data.items.map((each) => each.username)).not.toContain('del_7f3a2c91')
  })

  it('is an empty list for a community that does not exist, as the backend', async () => {
    expect(await getMembers('nope', null)).toMatchObject({
      ok: true,
      data: { items: [], nextCursor: null },
    })
  })

  it('checks the slug and the cursor before the network', async () => {
    network.calls = 0
    expect((await getMembers('../x', null)).ok).toBe(false)
    expect((await getMembers('defi', null, 'bad cursor!')).ok).toBe(false)
    expect(network.calls).toBe(0)
  })

  it('maps a member to a row: their page and name, no accuracy, follow unknown without a session', () => {
    const id = '00000000-0000-4000-8000-000000000001'
    expect(toMemberItem({ id, username: 'ana', avatarUrl: null, role: 'MODERATOR' }, null)).toEqual(
      {
        username: 'ana',
        displayName: null,
        path: '/user/ana',
        avatarUrl: null,
        accuracyRate: null,
        followed: null,
        isSelf: false,
      },
    )
    expect(
      toMemberItem(
        { id, username: 'ana', displayName: ' Ana ', avatarUrl: null, role: 'MEMBER' },
        'ana',
      ),
    ).toMatchObject({ displayName: 'Ana', isSelf: true })
    // Without a session nothing is followed, whatever the response says (the mocks answer as demo).
    expect(
      toMemberItem(
        { id, username: 'ana', avatarUrl: null, role: 'MEMBER', isFollowedByViewer: true },
        null,
      ),
    ).toMatchObject({ followed: null })
  })
})
