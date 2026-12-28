// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { addRecent, readRecent, recentPath, RECENT_MAX, type RecentPlace } from './recent-places'

const macro: RecentPlace = {
  kind: 'group',
  key: 'macro',
  slug: 'macro',
  handle: '#macro',
  name: 'Macro',
  avatarUrl: null,
}
const btc: RecentPlace = {
  kind: 'asset',
  key: 'BTC',
  slug: 'btc',
  handle: '$BTC',
  name: 'Bitcoin',
  avatarUrl: 'https://hqarefesoovfmibncivu.supabase.co/storage/v1/object/public/avatars/btc.png',
}
const raw = (value: unknown) => encodeURIComponent(JSON.stringify(value))

describe('recent places (specs/sidebar-sections SS-01 to SS-05)', () => {
  it('puts the last visit first, moving it up if it was there', () => {
    let value = addRecent(undefined, 'u1', macro)
    value = addRecent(value, 'u1', btc)
    expect(readRecent(value, 'u1')).toEqual([btc, macro])
    value = addRecent(value, 'u1', { ...macro, name: 'Macro & rates' })
    expect(readRecent(value, 'u1').map((item) => item.name)).toEqual(['Macro & rates', 'Bitcoin'])
  })

  it(`keeps the last ${RECENT_MAX}`, () => {
    let value: string | undefined
    for (let i = 0; i < 8; i++)
      value = addRecent(value, 'u1', { ...macro, key: `g${i}`, slug: `g${i}` })
    const keys = readRecent(value, 'u1').map((item) => item.key)
    expect(keys).toEqual(['g7', 'g6', 'g5', 'g4', 'g3'])
  })

  it("is empty for another account, and another account's visit starts a new list (SS-04)", () => {
    const value = addRecent(undefined, 'u1', macro)
    expect(readRecent(value, 'u2')).toEqual([])
    expect(readRecent(addRecent(value, 'u2', btc), 'u2')).toEqual([btc])
  })

  it('drops what does not look right, and a broken cookie is an empty list (SS-12)', () => {
    expect(readRecent('%E0%A4%A', 'u1')).toEqual([])
    expect(readRecent('not json', 'u1')).toEqual([])
    expect(
      readRecent(
        raw({
          owner: 'u1',
          items: [
            macro,
            { ...macro, kind: 'user' },
            { ...macro, key: '../evil' },
            { ...macro, key: 'x'.repeat(41) },
            { ...macro, avatarUrl: 'x'.repeat(301) },
            { ...macro, name: '' },
            null,
          ],
        }),
        'u1',
      ),
    ).toEqual([macro])
  })

  it('keeps a place whose photo is from another host, without the photo', () => {
    for (const avatarUrl of ['javascript:alert(1)', 'https://evil.example.com/a.png']) {
      expect(readRecent(raw({ owner: 'u1', items: [{ ...macro, avatarUrl }] }), 'u1')).toEqual([
        macro,
      ])
    }
  })

  it('builds the link from what it is, never from the cookie', () => {
    expect(recentPath(macro)).toBe('/hub/macro')
    expect(recentPath({ ...btc, key: 'XAU/USD' })).toBe('/asset/XAU%2FUSD')
  })
})
