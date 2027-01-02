// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { FOLLOWING_PAGES_MAX } from '../lib/match-person'
import { loadFollowing } from './following.action'

const deps = vi.hoisted(() => ({ getViewer: vi.fn(), getFollowing: vi.fn() }))
vi.mock('@/lib/session', () => ({ getViewer: deps.getViewer }))
vi.mock('../lib/messages-api', () => ({ getFollowing: deps.getFollowing }))

const ME = '00000000-0000-4000-8000-000000000001'
const person = (n: number) => ({
  userId: `00000000-0000-4000-8000-${String(100 + n).padStart(12, '0')}`,
  username: `user${n}`,
  displayName: null,
  avatarUrl: null,
})
const page = (items: unknown[], nextCursor: string | null) => ({
  ok: true,
  data: { items, nextCursor },
})

describe('loadFollowing (specs/message-compose DNM-3)', () => {
  beforeEach(() => {
    vi.resetAllMocks()
    deps.getViewer.mockResolvedValue({ id: ME, username: 'demo' })
  })

  it('refuses invalid input before the session', async () => {
    expect(await loadFollowing({ q: 42 })).toEqual({ ok: false, error: 'api.errors.INVALID' })
    expect(await loadFollowing({ q: 'x'.repeat(201) })).toEqual({
      ok: false,
      error: 'api.errors.INVALID',
    })
    expect(deps.getViewer).not.toHaveBeenCalled()
  })

  it('asks for a session', async () => {
    deps.getViewer.mockResolvedValue(null)
    expect(await loadFollowing({})).toEqual({ ok: false, error: 'api.errors.UNAUTHENTICATED' })
    expect(deps.getFollowing).not.toHaveBeenCalled()
  })

  it('without a query, gives one page of the session user, with its cursor (NM-05)', async () => {
    deps.getFollowing.mockResolvedValue(page([person(1)], 'c2'))
    expect(await loadFollowing({ cursor: 'c1' })).toEqual({
      ok: true,
      data: { items: [person(1)], nextCursor: 'c2', more: false },
    })
    expect(deps.getFollowing).toHaveBeenCalledWith(ME, { cursor: 'c1' })
  })

  it('treats an @ or spaces alone as no query', async () => {
    deps.getFollowing.mockResolvedValue(page([], null))
    await loadFollowing({ q: ' @ ' })
    expect(deps.getFollowing).toHaveBeenCalledWith(ME, { cursor: undefined })
  })

  it('with a query, reads the pages while there are more and gives every match', async () => {
    deps.getFollowing
      .mockResolvedValueOnce(page([person(1)], 'c2'))
      .mockResolvedValueOnce(page([], 'c3'))
      .mockResolvedValueOnce(page([person(3)], null))
    expect(await loadFollowing({ q: '@user' })).toEqual({
      ok: true,
      data: { items: [person(1), person(3)], nextCursor: null, more: false },
    })
    expect(deps.getFollowing).toHaveBeenNthCalledWith(2, ME, { q: 'user', cursor: 'c2' })
  })

  it('stops at 10 pages and says there may be more (NM-08)', async () => {
    deps.getFollowing.mockResolvedValue(page([person(1)], 'next'))
    const result = await loadFollowing({ q: 'user' })
    expect(deps.getFollowing).toHaveBeenCalledTimes(FOLLOWING_PAGES_MAX)
    expect(result.ok && result.data.more).toBe(true)
  })

  it('returns the error key of a failed page', async () => {
    deps.getFollowing
      .mockResolvedValueOnce(page([person(1)], 'c2'))
      .mockResolvedValueOnce({ ok: false, errorKey: 'api.errors.UNAVAILABLE' })
    expect(await loadFollowing({ q: 'user' })).toEqual({
      ok: false,
      error: 'api.errors.UNAVAILABLE',
    })
  })
})
