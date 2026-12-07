import { beforeEach, describe, expect, it, vi } from 'vitest'
import { postItem } from '../feed-items.fixture'
import { loadMoreSearch } from './load-more-search.action'

const deps = vi.hoisted(() => ({
  searchContent: vi.fn(),
  setRequestLocale: vi.fn(),
  getViewer: vi.fn(async () => ({ id: 'u1' }) as { id: string } | null),
}))
vi.mock('../lib/feed-api', () => ({ searchContent: deps.searchContent }))
vi.mock('next-intl/server', () => ({ setRequestLocale: deps.setRequestLocale }))
vi.mock('@/lib/session', () => ({ getViewer: deps.getViewer }))
vi.mock('../components/feed-items', () => ({ FeedItems: () => null }))

const ASSET = '00000000-0000-4000-8000-000000000001'

describe('loadMoreSearch (specs/search SR-18, SR-19)', () => {
  beforeEach(() => vi.clearAllMocks())

  it('rejects an asset that is not an id, a missing cursor or an unknown locale', async () => {
    for (const raw of [
      { asset: 'BTC', cursor: 'c', locale: 'en' },
      { q: 'btc', locale: 'en' },
      { q: 'btc', cursor: 'c', locale: 'fr' },
    ]) {
      expect(await loadMoreSearch(raw)).toEqual({ ok: false, error: 'api.errors.INVALID' })
    }
    expect(deps.searchContent).not.toHaveBeenCalled()
  })

  it('answers the next posts of a search or of an asset, as the viewer sees them', async () => {
    deps.searchContent.mockResolvedValue({
      ok: true,
      data: { items: [postItem], nextCursor: null },
    })
    const result = await loadMoreSearch({ asset: ASSET, cursor: 'c', locale: 'pt' })
    expect(deps.searchContent).toHaveBeenCalledWith(
      { q: undefined, asset: ASSET, cursor: 'c' },
      { signedIn: true },
    )
    expect(result).toMatchObject({ ok: true, data: { count: 1, nextCursor: null } })
  })

  it('answers a failure with its translation key', async () => {
    deps.searchContent.mockResolvedValue({ ok: false, errorKey: 'api.errors.UNAVAILABLE' })
    expect(await loadMoreSearch({ q: 'btc', cursor: 'c', locale: 'en' })).toEqual({
      ok: false,
      error: 'api.errors.UNAVAILABLE',
    })
  })
})
