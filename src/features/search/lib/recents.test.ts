import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  MAX_RECENTS,
  RECENTS_KEY,
  RECENTS_OWNER_KEY,
  claimRecents,
  clearRecents,
  isRecent,
  readRecents,
  removeRecent,
  saveRecent,
  type Recent,
} from './recents'

const query = (label: string): Recent => ({ kind: 'query', label })
const btc: Recent = { kind: 'asset', label: '$BTC', href: '/search?asset=BTC', colorKey: 'BTC' }

afterEach(() => {
  window.localStorage.clear()
  vi.restoreAllMocks()
})

describe('recent searches (specs/search SR-14 to SR-16)', () => {
  it('puts the newest first, without repeats', () => {
    saveRecent(query('oro'))
    saveRecent(btc)
    expect(saveRecent(query('ORO')).map((each) => each.label)).toEqual(['ORO', '$BTC'])
    expect(readRecents()).toHaveLength(2)
  })

  it(`keeps up to ${MAX_RECENTS}`, () => {
    for (let index = 0; index < 12; index++) saveRecent(query(`q${index}`))
    const recents = readRecents()
    expect(recents).toHaveLength(MAX_RECENTS)
    expect(recents[0]?.label).toBe('q11')
  })

  it('removes one, and all', () => {
    saveRecent(query('oro'))
    saveRecent(btc)
    expect(removeRecent(query('oro'))).toEqual([btc])
    expect(clearRecents()).toEqual([])
    expect(window.localStorage.getItem(RECENTS_KEY)).toBeNull()
  })

  it('drops what is stored broken', () => {
    window.localStorage.setItem(RECENTS_KEY, '{not json')
    expect(readRecents()).toEqual([])
    window.localStorage.setItem(
      RECENTS_KEY,
      JSON.stringify([
        btc,
        { kind: 'asset', label: '$X', href: 'https://evil.example' },
        { kind: 'user', label: '@x', href: '//evil.example' },
        { kind: 'group', label: '#x', href: '/hub/x', avatarUrl: 'javascript:alert(1)' },
        { kind: 'nope', label: 'x' },
        'text',
      ]),
    )
    expect(readRecents()).toEqual([btc])
  })

  it('works without storage, without recents', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('blocked')
    })
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('blocked')
    })
    expect(readRecents()).toEqual([])
    expect(() => saveRecent(btc)).not.toThrow()
  })

  it('accepts only internal paths and https or own images', () => {
    expect(isRecent({ ...btc, href: '/\\evil.example' })).toBe(false)
    expect(isRecent({ ...btc, avatarUrl: 'https://cdn.example/a.png' })).toBe(true)
    expect(isRecent({ ...btc, avatarUrl: '//cdn.example/a.png' })).toBe(false)
    expect(isRecent({ kind: 'query', label: 'x', href: '/search' })).toBe(false)
    expect(isRecent({ kind: 'query', label: 'x'.repeat(201) })).toBe(false)
  })
})

describe('claimRecents (2026-12-09)', () => {
  it("empties another viewer's recents, and keeps one's own", () => {
    claimRecents('@maria')
    saveRecent(query('oro'))
    claimRecents('@maria')
    expect(readRecents()).toEqual([query('oro')])

    claimRecents('guest')
    expect(readRecents()).toEqual([])
    expect(window.localStorage.getItem(RECENTS_OWNER_KEY)).toBe('guest')
  })

  it('adopts the recents kept before they had an owner', () => {
    saveRecent(query('oro'))
    claimRecents('@maria')
    expect(readRecents()).toEqual([query('oro')])
  })

  it('does nothing where the browser keeps nothing', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('blocked')
    })
    expect(() => claimRecents('@maria')).not.toThrow()
  })
})
