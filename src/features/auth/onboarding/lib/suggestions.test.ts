// @vitest-environment node
import { describe, expect, it } from 'vitest'
import type { FeedTeaser } from '../onboarding.types'
import { interestsOf, orderByIdentity, reasonFor, teasersOf } from './suggestions'

const topic = (slug: string) => ({ slug, name: slug })
const GROUPS = [
  { slug: 'macro', topics: [topic('macro'), topic('stocks')] },
  { slug: 'btc', topics: [topic('crypto')] },
  { slug: 'acciones', topics: [topic('stocks')] },
]

describe('interestsOf (OB3-12)', () => {
  it('joins the topics of the joined groups, in order and without repeating', () => {
    expect(interestsOf(['btc', 'macro', 'acciones'], GROUPS).map((each) => each.slug)).toEqual([
      'crypto',
      'macro',
      'stocks',
    ])
  })

  it('keeps a topic another joined group has, and ignores an unknown group', () => {
    expect(interestsOf(['acciones', 'gone'], GROUPS).map((each) => each.slug)).toEqual(['stocks'])
    expect(interestsOf([], GROUPS)).toEqual([])
  })
})

describe('orderByIdentity (OB3-14)', () => {
  const people = [
    { id: 'a', identity: 'ALIAS' as const },
    { id: 'b', identity: 'REAL' as const },
    { id: 'c', identity: null },
    { id: 'd', identity: 'REAL' as const },
    { id: 'e', identity: 'ALIAS' as const },
  ]
  const order = (identity: 'REAL' | 'ALIAS') =>
    orderByIdentity(people, identity).map((each) => each.id)

  it('puts the same identity first, keeping the backend order in each part', () => {
    expect(order('REAL')).toEqual(['b', 'd', 'a', 'c', 'e'])
    expect(order('ALIAS')).toEqual(['a', 'e', 'b', 'c', 'd'])
  })
})

describe('reasonFor (OB3-15)', () => {
  it('names the first group in common', () => {
    expect(reasonFor({ communities: ['btc', 'macro'] }, ['acciones', 'macro'])).toEqual({
      kind: 'shared',
      group: 'macro',
    })
  })

  it('falls back to their two main groups, one, or nothing', () => {
    expect(reasonFor({ communities: ['btc', 'macro', 'ipos'] }, [])).toEqual({
      kind: 'main',
      groups: ['btc', 'macro'],
    })
    expect(reasonFor({ communities: ['btc'] }, ['macro'])).toEqual({
      kind: 'main',
      groups: ['btc'],
    })
    expect(reasonFor({ communities: [] }, ['macro'])).toBeNull()
  })
})

describe('teasersOf (OB3-17)', () => {
  const teaser = (id: string, createdAt: string | null): FeedTeaser => ({
    id,
    title: id,
    communityHandle: '#macro',
    authorHandle: '@maria',
    createdAt,
    type: 'POST',
    score: 1,
    commentCount: 0,
  })

  it('keeps the three newest, each once, and skips missing ones', () => {
    const list = [
      teaser('old', '2026-12-01T00:00:00Z'),
      null,
      teaser('new', '2026-12-20T00:00:00Z'),
      teaser('mid', '2026-12-10T00:00:00Z'),
      teaser('new', '2026-12-20T00:00:00Z'),
      teaser('older', '2026-11-01T00:00:00Z'),
    ]
    expect(teasersOf(list).map((each) => each.id)).toEqual(['new', 'mid', 'old'])
  })

  it('puts the ones without a date last', () => {
    const list = [teaser('undated', null), teaser('dated', '2026-12-01T00:00:00Z')]
    expect(teasersOf(list, 5).map((each) => each.id)).toEqual(['dated', 'undated'])
    expect(teasersOf([])).toEqual([])
  })
})
