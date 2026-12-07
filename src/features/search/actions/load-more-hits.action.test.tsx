import { beforeEach, describe, expect, it, vi } from 'vitest'
import { loadMoreHits } from './load-more-hits.action'

const deps = vi.hoisted(() => ({
  searchHits: vi.fn(),
  setRequestLocale: vi.fn(),
  getViewer: vi.fn(async () => null as { id: string } | null),
}))
vi.mock('../lib/search-api', () => ({ searchHits: deps.searchHits }))
vi.mock('next-intl/server', () => ({ setRequestLocale: deps.setRequestLocale }))
vi.mock('@/lib/session', () => ({ getViewer: deps.getViewer }))
// The rows have their own tests; here only validation and paging matter.
vi.mock('../components/hit-list', () => ({ HitItems: () => null }))

const page = (count: number, nextCursor: string | null) => ({
  ok: true,
  data: {
    assets: [],
    groups: Array.from({ length: count }, (_, index) => ({ kind: 'group', slug: `g${index}` })),
    users: [],
    nextCursor,
  },
})

describe('loadMoreHits (specs/search SR-18)', () => {
  beforeEach(() => vi.clearAllMocks())

  it('rejects an odd tab, text, cursor or locale, without asking', async () => {
    for (const raw of [
      null,
      { tab: 'posts', q: 'a', cursor: 'c', locale: 'en' },
      { tab: 'groups', q: '', cursor: 'c', locale: 'en' },
      { tab: 'groups', q: 'a', cursor: 'a b', locale: 'en' },
      { tab: 'groups', q: 'a', cursor: 'c', locale: 'fr' },
    ]) {
      expect(await loadMoreHits(raw)).toEqual({ ok: false, error: 'api.errors.INVALID' })
    }
    expect(deps.searchHits).not.toHaveBeenCalled()
  })

  it('answers the next page, counted, with its cursor', async () => {
    deps.searchHits.mockResolvedValue(page(3, 'next'))
    const result = await loadMoreHits({ tab: 'groups', q: 'de', cursor: 'b2Zm', locale: 'es' })
    expect(deps.searchHits).toHaveBeenCalledWith('groups', 'de', 'b2Zm')
    expect(deps.setRequestLocale).toHaveBeenCalledWith('es')
    expect(result).toMatchObject({ ok: true, data: { count: 3, nextCursor: 'next' } })
  })

  it('answers a failure with its translation key', async () => {
    deps.searchHits.mockResolvedValue({ ok: false, errorKey: 'api.errors.UNAVAILABLE' })
    expect(await loadMoreHits({ tab: 'users', q: 'a', cursor: 'c', locale: 'en' })).toEqual({
      ok: false,
      error: 'api.errors.UNAVAILABLE',
    })
  })
})
