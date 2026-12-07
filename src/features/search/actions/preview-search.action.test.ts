// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { previewSearchAction } from './preview-search.action'

const deps = vi.hoisted(() => ({ previewSearch: vi.fn() }))
vi.mock('../lib/search-api', () => deps)

const EMPTY = { assets: [], groups: [], users: [] }

beforeEach(() => {
  deps.previewSearch.mockReset().mockResolvedValue({ ok: true, data: EMPTY })
})

describe('previewSearchAction (specs/search SR-06, SR-09, SR-23)', () => {
  it('asks for the text without its prefix, narrowed to its kind', async () => {
    expect(await previewSearchAction('$aapl')).toEqual({ ok: true, data: EMPTY })
    expect(deps.previewSearch).toHaveBeenCalledWith('aapl', 'asset')
    await previewSearchAction('  oro ')
    expect(deps.previewSearch).toHaveBeenLastCalledWith('oro', null)
  })

  it('refuses what is not a short text, without asking', async () => {
    for (const raw of [42, 'x'.repeat(121), 'a\u0007b']) {
      expect(await previewSearchAction(raw)).toEqual({ ok: false, error: 'api.errors.INVALID' })
    }
    expect(deps.previewSearch).not.toHaveBeenCalled()
  })

  it('answers a failure with its translation key', async () => {
    deps.previewSearch.mockResolvedValue({ ok: false, errorKey: 'api.errors.UNAVAILABLE' })
    expect(await previewSearchAction('btc')).toEqual({
      ok: false,
      error: 'api.errors.UNAVAILABLE',
    })
  })
})
