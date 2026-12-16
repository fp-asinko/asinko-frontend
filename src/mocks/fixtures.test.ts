import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'
import {
  adSchema,
  assetSchema,
  commentSchema,
  communitySchema,
  pollSchema,
  postSchema,
  profileSchema,
  type RawComment,
} from '@/lib/api/contract'
import { ADS } from './fixtures/ads'
import { ASSETS } from './fixtures/assets'
import { COMMENTS_BY_CONTENT } from './fixtures/comments'
import { COMMUNITIES } from './fixtures/communities'
import { MOCK_NOW } from './fixtures/ids'
import { POLLS } from './fixtures/polls'
import { POSTS } from './fixtures/posts'
import { PROFILES } from './fixtures/users'
import { MOCK_ROUTES } from './handlers'

// F-37: mocks respect the contract. A fixture or handler output that breaks its schema fails here.
describe('mock fixtures match the contract schemas', () => {
  // The fixtures are dated from MOCK_NOW, and the handlers judge them by the clock: the examples run
  // on the fixtures' day, so they do not rot as the real date moves on (an open thesis stopped being
  // cancellable on 2026-12-15, inside the last tenth of its term). Only Date: timers stay real.
  beforeAll(() => {
    vi.useFakeTimers({ toFake: ['Date'], now: MOCK_NOW })
  })
  afterAll(() => {
    vi.useRealTimers()
  })

  it.each([
    ['profiles', PROFILES, profileSchema],
    ['communities', COMMUNITIES, communitySchema],
    ['assets', ASSETS, assetSchema],
    ['posts', POSTS, postSchema],
    ['polls', POLLS, pollSchema],
    ['comments', Object.values(COMMENTS_BY_CONTENT).flat(), commentSchema],
    // P-031 (specs/ads): the six pieces, each with its file and its size.
    ['ads', ADS, adSchema],
  ] as const)('%s', (_name, records, schema) => {
    for (const record of records) {
      const parsed = schema.safeParse(record)
      expect(parsed.success, JSON.stringify(parsed.error?.issues)).toBe(true)
    }
  })

  it.each(MOCK_ROUTES.map((route) => [`${route.method} ${route.path}`, route] as const))(
    '%s returns a body that matches its schema',
    async (_name, route) => {
      const { status, body } = await route.handler(route.example)
      expect(status).toBeGreaterThanOrEqual(200)
      expect(status).toBeLessThan(300)
      const parsed = route.schema.safeParse(body)
      expect(parsed.success, JSON.stringify(parsed.error?.issues)).toBe(true)
    },
  )
})

describe('mock data is internally consistent', () => {
  function flatten(comments: RawComment[]): RawComment[] {
    return comments.flatMap((comment) => [comment, ...flatten(comment.replies)])
  }

  it('has unique ids across every collection', () => {
    const ids = [
      ...PROFILES,
      ...COMMUNITIES,
      ...ASSETS,
      ...POSTS,
      ...POLLS,
      ...flatten(Object.values(COMMENTS_BY_CONTENT).flat()),
    ].map((record) => record.id)
    expect(new Set(ids).size).toBe(ids.length)
  })

  it('gives every asset the backend shape of logoUrl, without a network dependency (SA-15)', () => {
    for (const asset of ASSETS) {
      // Like the communities' avatarUrl: null, so CI never loads a remote logo.
      expect(asset).toHaveProperty('logoUrl', null)
    }
  })

  it('resolves every mention to the exact text it covers', () => {
    for (const post of POSTS) {
      for (const entity of post.entities ?? []) {
        const [start, end] = entity.position
        expect(post.body.slice(start, end)).toBe(entity.raw)
      }
    }
  })

  it('includes the three mention types somewhere', () => {
    const types = new Set(POSTS.flatMap((post) => post.entities ?? []).map((e) => e.type))
    expect(types).toEqual(new Set(['TICKER', 'COMMUNITY', 'MENTION']))
  })

  it('keeps each commentCount equal to its comments, without deleted ones (as the backend)', () => {
    for (const content of [...POSTS, ...POLLS]) {
      const alive = flatten(COMMENTS_BY_CONTENT[content.id] ?? []).filter((each) => !each.deleted)
      expect(alive.length, content.id).toBe(content.commentCount)
    }
  })

  it('carries the community summary of each piece of content (P-004, P-010)', () => {
    for (const content of [...POSTS, ...POLLS]) {
      const community = COMMUNITIES.find((each) => each.id === content.communityId)
      expect(content.community).toEqual({
        id: community?.id,
        slug: community?.slug,
        name: community?.name,
        type: community?.type,
        avatarUrl: community?.avatarUrl,
        viewerMembership: community?.viewerMembership,
      })
    }
  })

  it('sends an empty body for deleted posts and comments (P-008)', () => {
    const comments = flatten(Object.values(COMMENTS_BY_CONTENT).flat())
    for (const deleted of [...POSTS, ...comments].filter((each) => each.deleted)) {
      expect(deleted.body).toBe('')
    }
  })

  it('wires replies to their parent and replyCount to the replies', () => {
    for (const comment of flatten(Object.values(COMMENTS_BY_CONTENT).flat())) {
      expect(comment.replyCount).toBe(comment.replies.length)
      for (const reply of comment.replies) expect(reply.parentCommentId).toBe(comment.id)
    }
  })
})

describe('mock ads (specs/ads)', () => {
  it('point at pieces that exist, with their real size', async () => {
    const { existsSync } = await import('node:fs')
    const path = await import('node:path')
    for (const ad of ADS) {
      expect(existsSync(path.resolve(process.cwd(), 'public', ad.image!.url.slice(1)))).toBe(true)
      expect(ad.image!.alt.length).toBeGreaterThan(0)
    }
  })
})

describe('random mock ads (specs/ads, PO 2026-10-24)', () => {
  it('picks one per place at random, never the same one twice in a row', async () => {
    const { randomAds } = await import('./fixtures/ads')
    // A random that always says "the first": the second pick has to skip it.
    const ads = randomAds(4, () => 0)
    expect(ads).toHaveLength(4)
    for (let index = 1; index < ads.length; index++) {
      expect(ads[index]!.id).not.toBe(ads[index - 1]!.id)
    }
    // Over many pages, every piece shows up.
    const seen = new Set(Array.from({ length: 200 }, () => randomAds(1)[0]!.id))
    expect(seen.size).toBe(ADS.length)
  })
})
