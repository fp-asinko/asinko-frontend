// @vitest-environment node
import { describe, expect, it } from 'vitest'
import type { RawContentFeedItem } from '@/lib/api/contract'
import { assetBySymbol } from './fixtures/assets'
import { POLLS } from './fixtures/polls'
import { POSTS } from './fixtures/posts'
import { THESES } from './fixtures/theses'
import { mockSearch } from './search'

// The search mock imitates MVP-193 (docs/references/api/E04 § Búsqueda, specs/search SR-26).
const FEED: RawContentFeedItem[] = [
  ...POSTS.map((content) => ({ kind: 'POST' as const, content })),
  ...POLLS.map((content) => ({ kind: 'POLL' as const, content })),
  ...THESES.map((content) => ({ kind: 'THESIS' as const, content })),
]

type Hit = {
  symbol?: string
  slug?: string
  username?: string
  type?: string
  description?: string | null
}
const search = (query: Record<string, string>) =>
  mockSearch(query, FEED) as {
    assets: Hit[]
    communities: Hit[]
    users: Hit[]
    content: RawContentFeedItem[]
    nextCursor: string | null
  }

describe('mockSearch', () => {
  it('previews the four lists, up to 10 each, without a cursor', () => {
    const result = search({ q: 'bt' })
    expect(result.assets[0]?.symbol).toBe('BTC')
    for (const list of [result.assets, result.communities, result.users, result.content]) {
      expect(list.length).toBeLessThanOrEqual(10)
    }
    expect(result.nextCursor).toBeNull()
  })

  it("sends each group's description, as its page (P-064)", () => {
    const [defi] = search({ q: 'defi', type: 'community' }).communities
    expect(defi).toMatchObject({
      slug: 'defi',
      description: 'Protocols, yields and risks of decentralized finance.',
    })
  })

  it('puts the exact symbol first', () => {
    expect(search({ q: 'eth' }).assets[0]?.symbol).toBe('ETH')
  })

  it('ignores accents and case', () => {
    expect(search({ q: 'MARIA' }).users.map((each) => each.username)).toContain('maria')
    expect(search({ q: 'maría' }).users.map((each) => each.username)).toContain('maria')
  })

  it('answers the visible name, null when it says the same as the username', () => {
    const [maria] = search({ q: 'maria', type: 'user' }).users as Array<{ displayName: unknown }>
    expect(maria?.displayName).toBe('María Ruiz')
  })

  it('with one letter, searches only by prefix and never content', () => {
    const result = search({ q: 'b' })
    expect(result.content).toEqual([])
    for (const asset of result.assets as Array<{ symbol: string; name: string }>) {
      expect([asset.symbol, asset.name].some((each) => each.toLowerCase().startsWith('b'))).toBe(
        true,
      )
    }
    expect(search({ q: 'b', type: 'content' }).content).toEqual([])
  })

  it('never lists asset groups nor personal channels', () => {
    const types = search({ q: 'b', type: 'community' }).communities.map((each) => each.type)
    expect(types).not.toContain('SYSTEM_ASSET')
    expect(types).not.toContain('PERSONAL_CHANNEL')
  })

  it('answers only the list of the type asked for', () => {
    const result = search({ q: 'bt', type: 'asset' })
    expect(result.assets[0]?.symbol).toBe('BTC')
    expect(result.communities).toEqual([])
    expect(result.users).toEqual([])
  })

  it('pages a type 20 at a time, with a cursor', () => {
    const post = POSTS.find((each) => !each.deleted)!
    const many = Array.from({ length: 25 }, (_, index) => ({
      kind: 'POST' as const,
      content: {
        ...post,
        id: `${post.id.slice(0, -2)}${String(index).padStart(2, '0')}`,
        title: 'zzq',
      },
    }))
    const first = mockSearch({ q: 'zzq', type: 'content' }, many)
    expect(first.content).toHaveLength(20)
    const second = mockSearch({ q: 'zzq', type: 'content', cursor: first.nextCursor! }, many)
    expect(second.content).toHaveLength(5)
    expect(second.nextCursor).toBeNull()
  })

  it("finds an asset's content by its id, even without q", () => {
    const btc = assetBySymbol('BTC')!
    const { content } = search({ type: 'content', asset: btc.id })
    expect(content.length).toBeGreaterThan(0)
    expect(search({ type: 'content', asset: 'BTC' }).content).toEqual([])
  })

  it('searches content by its text, never deleted posts', () => {
    const deleted = POSTS.find((each) => each.deleted)!
    const { content } = search({ q: deleted.title.slice(0, 12), type: 'content' })
    expect(content.some((each) => each.content.id === deleted.id)).toBe(false)
  })

  it('ignores an unknown type and answers empty without q', () => {
    expect(search({ q: '', type: 'nope' })).toEqual({
      assets: [],
      communities: [],
      users: [],
      content: [],
      nextCursor: null,
    })
  })
})
