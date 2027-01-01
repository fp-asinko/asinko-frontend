// @vitest-environment node
import { liveAuthor } from './authors'
import { describe, expect, it } from 'vitest'
import type { RawPost } from '@/lib/api/contract'
import { COMMUNITIES } from '@/mocks/fixtures/communities'
import { extractEntities } from '@/mocks/fixtures/entities'
import { POLLS } from '@/mocks/fixtures/polls'
import { POSTS } from '@/mocks/fixtures/posts'
import { THESES } from '@/mocks/fixtures/theses'
import type { PostItem } from '../feed.types'
import {
  indexCommunities,
  mentionEntities,
  toCardCommunity,
  toAdItem,
  toFeedItem,
  toFeedReason,
  toPollItem,
  toPostItem,
  toThesisItem,
} from './mappers'

const communities = indexCommunities(COMMUNITIES)
const post = (n: number) => POSTS[n - 1]!

describe('toPostItem', () => {
  it('resolves the community handle and marks the mentions', () => {
    const item = toPostItem(post(1), communities)
    expect(item.community).toMatchObject({ slug: 'btc', name: '$BTC', handle: '$BTC' })
    expect(item.author).toMatchObject({ username: 'maria', handle: '@maria', accuracyRate: 0.74 })
    expect(item.body).toContain('[$BTC](asinko:asset/BTC)')
    expect(item.body).toContain('[#trading-on-chain](asinko:community/trading-on-chain)')
    expect(item.media).toEqual({ type: 'image', url: '/mocks/chart-btc.svg', alt: null })
    // Its page, with the slug of its title (specs/post-create-detail § 1).
    expect(item.path).toMatch(new RegExp(`^/post/${item.id}/[a-z0-9-]+$`))
  })

  it('maps its related ones as mentions with their page, the symbol from the name (BA-07, BA-10)', () => {
    const item = toPostItem(
      {
        ...post(1),
        related: [
          {
            id: COMMUNITIES[0]!.id,
            slug: 'brk-b',
            name: '$BRK.B',
            type: 'SYSTEM_ASSET',
            avatarUrl: null,
          },
          {
            id: COMMUNITIES[1]!.id,
            slug: 'macro',
            name: '#macro',
            type: 'SYSTEM_CATEGORY',
            avatarUrl: null,
          },
        ],
      },
      communities,
    )
    expect(item.related).toEqual([
      { handle: '$BRK.B', path: '/asset/BRK.B' },
      { handle: '#macro', path: '/hub/macro' },
    ])
    expect(toPostItem({ ...post(1), related: undefined }, communities).related).toEqual([])
  })

  it('shows the real domain of links', () => {
    expect(toPostItem(post(6), communities).media).toEqual({
      type: 'link',
      url: 'https://www.argentina.gob.ar/cnv',
      domain: 'argentina.gob.ar',
    })
  })

  it('drops unsafe links and images', () => {
    const base = post(6)
    const js: RawPost = { ...base, url: 'javascript:alert(1)' }
    const image: RawPost = { ...post(1), imageUrl: 'http://evil.example/x.png' }
    // A host outside the allowlist (the seed's placeholders) would make next/image throw.
    const unknownHost: RawPost = { ...post(1), imageUrl: 'https://placehold.co/800x450' }
    const protocolRelative: RawPost = { ...post(1), imageUrl: '//evil.example/x.png' }
    expect(toPostItem(js, communities).media).toBeNull()
    expect(toPostItem(image, communities).media).toBeNull()
    expect(toPostItem(protocolRelative, communities).media).toBeNull()
    expect(toPostItem(unknownHost, communities).media).toBeNull()
  })

  it('handles system, edited and deleted posts', () => {
    expect(toPostItem(post(8), communities).author).toBeNull()
    expect(toPostItem(post(10), communities).edited).toBe(true)
    const deleted = toPostItem(post(12), communities)
    expect(deleted).toMatchObject({ deleted: true, body: '', media: null })
  })

  it('keeps nothing of a deleted account but the fact, not even its del_… name (BR-02)', () => {
    const byDeleted = POSTS.find((each) => each.creator?.deleted)!
    const item = toPostItem(byDeleted, communities)
    expect(item.author).toEqual({ deleted: true })
    expect(JSON.stringify(item.author)).not.toContain('del_')
    expect(item.body).toContain('2s10s')
  })

  it('takes the community from the content, whatever page of communities it is on (BC-01)', () => {
    const elsewhere: RawPost = {
      ...post(1),
      community: {
        id: '00000000-0000-4000-8000-00000000ffff',
        slug: 'options-flow',
        name: 'Options flow',
        type: 'USER_PUBLIC',
        avatarUrl: null,
        viewerMembership: null,
      },
    }
    // No communities list at all: the card is still named.
    expect(toPostItem(elsewhere, indexCommunities([])).community).toMatchObject({
      slug: 'options-flow',
      name: 'Options flow',
      handle: '#options-flow',
    })
  })

  it('leaves $ and # mentions as plain text without the communities to resolve them', () => {
    const item = toPostItem(post(1), indexCommunities([]))
    expect(item.body).not.toContain('asinko:community/')
  })
})

describe('toPollItem', () => {
  it('computes each option share when results are visible', () => {
    const poll = toPollItem(POLLS[0]!, communities)
    expect(poll.resultsVisible).toBe(true)
    const total = poll.options.reduce((sum, option) => sum + (option.votes ?? 0), 0)
    expect(poll.totalVotes).toBe(total)
    expect(poll.options[1]!.share).toBeCloseTo(892 / total)
  })

  it('hides the results until voting (ON_VOTE)', () => {
    const poll = toPollItem(POLLS[1]!, communities)
    expect(poll.resultsVisible).toBe(false)
    expect(poll.options.every((option) => option.share === null)).toBe(true)
  })

  it('takes its community from the content (P-004)', () => {
    expect(toPollItem(POLLS[0]!, communities).community).toMatchObject({
      slug: 'btc',
      name: '$BTC',
      handle: '$BTC',
    })
  })

  it('maps through the feed item kind', () => {
    expect(toFeedItem({ kind: 'POLL', content: POLLS[2]! }, communities)?.kind).toBe('poll')
    expect(toFeedItem({ kind: 'POST', content: post(2) }, communities)?.kind).toBe('post')
  })

  it('marks the mentions of its description, as a post body (specs/poll-create Q9, P-067)', () => {
    const description = 'Will $BTC hold? Talk it over in #trading-on-chain.'
    const poll = toPollItem(
      { ...POLLS[0]!, description, entities: extractEntities(description) },
      communities,
    )
    expect(poll.description).toContain('[$BTC](asinko:asset/BTC)')
    expect(poll.description).toContain('[#trading-on-chain](asinko:community/trading-on-chain)')
  })

  it("has no description when blank or not sent, and drops the options' (Q9)", () => {
    expect(toPollItem({ ...POLLS[0]!, description: '   ' }, communities).description).toBeNull()
    const { description: _unused, ...without } = { ...POLLS[0]!, description: null }
    expect(toPollItem(without, communities).description).toBeNull()
    expect(POLLS[0]!.options.some((option) => option.description)).toBe(true)
    expect(toPollItem(POLLS[0]!, communities).options[0]).not.toHaveProperty('description')
  })

  it('treats a poll with no votes as 0% each', () => {
    const empty = {
      ...POLLS[0]!,
      totalVotes: 0,
      options: POLLS[0]!.options.map((option) => ({ ...option, voteCount: 0 })),
    }
    expect(toPollItem(empty, communities).options.every((option) => option.share === 0)).toBe(true)
  })
})

describe('toCardCommunity (specs/community-first CF-04, P-010)', () => {
  const storage = 'https://hqarefesoovfmibncivu.supabase.co/storage/v1/object/public/c/acciones.png'
  const defi = COMMUNITIES.find((each) => each.slug === 'defi')!
  const base = {
    id: defi.id,
    slug: defi.slug,
    name: defi.name,
    type: defi.type,
    avatarUrl: null,
    viewerMembership: null,
  }

  it('takes avatar and membership from the summary (P-010)', () => {
    expect(
      toCardCommunity({ ...base, avatarUrl: storage, viewerMembership: 'MEMBER' }, true),
    ).toMatchObject({ handle: '#defi', avatarUrl: storage, personal: false, viewerIsMember: true })
    expect(toCardCommunity(base, true)).toMatchObject({ avatarUrl: null, viewerIsMember: false })
  })

  it('has no membership without a session, even if the summary says so', () => {
    expect(toCardCommunity({ ...base, viewerMembership: 'MEMBER' }, false).viewerIsMember).toBe(
      null,
    )
  })

  it('drops an avatar from a host next/image does not allow', () => {
    expect(
      toCardCommunity({ ...base, avatarUrl: 'https://evil.example/a.png' }, false).avatarUrl,
    ).toBeNull()
  })

  it('marks the personal channel of a user', () => {
    expect(toCardCommunity({ ...base, type: 'PERSONAL_CHANNEL' }, true).personal).toBe(true)
  })
})

describe('mentionEntities (BC-02)', () => {
  it('takes only the $ and # mentions of the posts, the ones that need a community to link', () => {
    const entities = mentionEntities([{ kind: 'POST', content: post(1) }])
    expect(entities.length).toBeGreaterThan(0)
    expect(entities.every((entity) => entity.type !== 'MENTION')).toBe(true)
    expect(mentionEntities([{ kind: 'POST', content: { ...post(1), entities: [] } }])).toEqual([])
  })

  it("takes them from a poll's description too (P-067)", () => {
    const description = 'Will $BTC hold?'
    const entities = mentionEntities([
      {
        kind: 'POLL',
        content: { ...POLLS[0]!, description, entities: extractEntities(description) },
      },
    ])
    expect(entities.map((entity) => entity.raw)).toEqual(['$BTC'])
  })
})

describe('toFeedReason (specs/explore-v1 Q1, EX-02)', () => {
  const macro = COMMUNITIES.find((each) => each.slug === 'macro')!
  const btc = COMMUNITIES.find((each) => each.slug === 'btc')!
  const via = (community: typeof macro) => {
    const { id, slug, name, type, avatarUrl } = community
    return { id, slug, name, type, avatarUrl }
  }

  it('names the followed community that brought it, a group or an asset', () => {
    expect(toFeedReason({ type: 'SIMILAR', via: via(macro), countryCode: null })).toEqual({
      type: 'similar',
      community: { handle: '#macro', path: '/hub/macro' },
    })
    expect(toFeedReason({ type: 'SIMILAR', via: via(btc), countryCode: null })).toEqual({
      type: 'similar',
      community: { handle: '$BTC', path: '/asset/BTC' },
    })
  })

  it('keeps the country code of a popular item in the country', () => {
    expect(toFeedReason({ type: 'COUNTRY', via: null, countryCode: 'AR' })).toEqual({
      type: 'country',
      countryCode: 'AR',
    })
  })

  it('has no line for what the card already says, nor for an incomplete or unknown reason', () => {
    for (const reason of [
      { type: 'FOLLOWING', via: null, countryCode: null },
      { type: 'TRENDING', via: null, countryCode: null },
      { type: 'SIMILAR', via: null, countryCode: null },
      { type: 'COUNTRY', via: null, countryCode: null },
      { type: 'NEW_POOL', via: via(macro), countryCode: 'AR' },
      null,
      undefined,
    ]) {
      expect(toFeedReason(reason)).toBeNull()
    }
  })

  it('reaches the card only when the feed explains itself', () => {
    const reason = { type: 'COUNTRY', via: null, countryCode: 'AR' }
    const item = { kind: 'POST' as const, content: post(1), reason }
    expect((toFeedItem(item, communities, false, true) as PostItem).reason).toEqual({
      type: 'country',
      countryCode: 'AR',
    })
    expect((toFeedItem(item, communities) as PostItem).reason).toBeNull()
  })
})

describe('toAdItem (specs/ads AD-06)', () => {
  const raw = {
    id: '00000000-0000-4000-8000-000000031001',
    advertiser: { name: 'eToro', logoUrl: null },
    body: null,
    url: 'https://www.etoro.com/crypto/',
    image: { url: '/mocks/ads/etoro-crypto.jpg', width: 480, height: 320, alt: 'Buy crypto' },
  }

  it('takes an http(s) ad, with its real domain and its image size', () => {
    expect(toAdItem(raw)).toEqual({
      kind: 'ad',
      id: raw.id,
      advertiser: 'eToro',
      logoUrl: null,
      body: null,
      url: 'https://www.etoro.com/crypto/',
      domain: 'etoro.com',
      image: { src: '/mocks/ads/etoro-crypto.jpg', width: 480, height: 320, alt: 'Buy crypto' },
    })
  })

  it('leaves out any other link', () => {
    for (const url of ['javascript:alert(1)', 'data:text/html,hi', 'ftp://x.com', 'not a url']) {
      expect(toAdItem({ ...raw, url })).toBeNull()
    }
  })
})

describe('toThesisItem (specs/thesis-detail § 2)', () => {
  const byState = (state: string) => THESES.find((each) => each.state === state)!

  it('maps an open thesis with its page, asset, target, reference and conviction', () => {
    const raw = byState('OPEN')
    const item = toThesisItem(raw, true)
    expect(item).toMatchObject({
      kind: 'thesis',
      path: `/thesis/${raw.id}`,
      state: 'open',
      asset: { symbol: 'BTC', name: 'Bitcoin', path: '/asset/BTC' },
      target: { direction: 'above', price: 150000 },
      conviction: 3,
      resolution: null,
      cancellation: null,
      argumentCount: { pro: 3, contra: 1 },
    })
    expect(item.reference?.price).toBe(raw.referencePrice)
    expect(item.author).toMatchObject({ username: 'maria' })
    expect(item.community).toMatchObject({ slug: 'btc', handle: '$BTC' })
  })

  it('keeps an expired one apart from an open one: its author can no longer post updates (P-054)', () => {
    const item = toThesisItem(byState('EXPIRED'))
    // thesis-route-page shows the updates form only with state 'open' (TA-10).
    expect(item.state).toBe('expired')
    // Waiting for its closing price: not an outcome yet.
    expect(item.resolution).toBeNull()
  })

  it('shows an open one past its deadline as waiting, without cancelling nor answering (RV-01, RV-02)', () => {
    const open = byState('OPEN')
    const past = {
      ...open,
      deadline: new Date(Date.now() - 3600_000).toISOString(),
      canCancel: true,
      agreement: { yes: 4, no: 2, viewerVote: null, canVote: true },
    }
    const item = toThesisItem(past, true)
    expect(item.state).toBe('expired')
    expect(item.canCancel).toBe(false)
    expect(item.agreement).toMatchObject({ yes: 4, no: 2, canVote: false })
    // Before its deadline, as the backend says.
    const ahead = toThesisItem({ ...past, deadline: new Date(Date.now() + 3600_000).toISOString() })
    expect(ahead).toMatchObject({ state: 'open', canCancel: true, agreement: { canVote: true } })
  })

  it('says how a resolved one ended, and why a cancelled one was', () => {
    expect(toThesisItem(byState('CORRECT')).resolution).toMatchObject({
      price: 182.47,
      source: 'automatic',
    })
    // Disputed is not resolved: no outcome yet.
    expect(toThesisItem(byState('DISPUTED')).resolution).toBeNull()
    expect(toThesisItem(byState('CANCELLED'))).toMatchObject({
      target: null,
      asset: null,
      cancellation: { reason: 'Posted twice by mistake.' },
    })
  })

  it('carries today’s price when the backend sends it, stale or not (specs/thesis-identity TI-06)', () => {
    const raw = byState('OPEN')
    expect(toThesisItem(raw).current).toBeNull()
    const priced = {
      ...raw,
      asset: {
        ...raw.asset!,
        price: 91000,
        priceUpdatedAt: '2026-11-05T12:00:00.000Z',
        priceStale: true,
      },
    }
    expect(toThesisItem(priced).current).toEqual({
      price: 91000,
      at: '2026-11-05T12:00:00.000Z',
      stale: true,
    })
  })

  it('shows its author’s accuracy as the backend sends it, null under five (BB-05)', () => {
    const raw = byState('OPEN')
    const author = (accuracyRate: number | null, resolvedCount: number) =>
      liveAuthor(
        toThesisItem({ ...raw, creator: { ...raw.creator!, accuracyRate, resolvedCount } }).author,
      )
    // The backend applies the threshold: the front no longer hides a rate it sends.
    expect(author(1, 3)?.accuracyRate).toBe(1)
    expect(author(null, 4)?.accuracyRate).toBeNull()
  })

  it('carries its number among its author’s, never a system one’s (specs/thesis-number TN-05)', () => {
    const raw = byState('OPEN')
    expect(toThesisItem(raw).number).toBeNull()
    expect(toThesisItem({ ...raw, authorSequence: 12 }).number).toBe(12)
    expect(toThesisItem({ ...raw, authorSequence: 12, creatorType: 'SYSTEM' }).number).toBeNull()
  })

  it('takes a feed item of kind THESIS, with its reason in Explore', () => {
    const item = toFeedItem(
      { kind: 'THESIS', content: byState('OPEN'), reason: null },
      communities,
      true,
      true,
    )
    expect(item).toMatchObject({ kind: 'thesis', reason: null })
  })
})
