import { describe, expect, it } from 'vitest'
import {
  activeCommunitiesSchema,
  activeCommunitySchema,
  assetPageSchema,
  assetSchema,
  commentListSchema,
  communitySchema,
  communityMemberSchema,
  featuredListSchema,
  featuredSchema,
  feedItemSchema,
  profileSchema,
  quizContentSchema,
  quizDimensionSchema,
  quizInvestorSchema,
  quizQuestionSchema,
  searchCommunitySchema,
  searchResultSchema,
  searchUserSchema,
  thesisSchema,
  userCommentSchema,
  userSummarySchema,
  widgetListSchema,
  widgetSchema,
} from '@/lib/api/contract'
import { paginatedSchema } from '@/lib/api/schemas'
import { createApiClient } from '@/lib/api/create-client'
import type { EndpointPattern } from '@/lib/api/path'
import { MOCK_ROUTES } from './handlers'

// Contract drift detector (api-integration.md § Smoke tests): every implemented endpoint with a
// liveExample is called on the real dev backend and its response validated with the mock's schema.
// Set by vitest.smoke.config.mts (test infrastructure, not app code).
// The deploy of asinko-app's dev branch (Vercel), never production (asinko-app-web.vercel.app).
// http://localhost:3001 for a local backend.
const baseUrl =
  process.env.API_SMOKE_BASE_URL ?? 'https://asinko-app-web-git-dev-asinko1.vercel.app'
const failures: unknown[] = []
// Same reason as the test timeout: the dev database is far from the local backend.
const api = createApiClient({
  baseUrl,
  timeoutMs: 60_000,
  onUnexpected: (failure) => failures.push(failure),
})

const live = MOCK_ROUTES.filter((route) => route.kind === 'contract' && route.liveExample)

describe(`contract smoke against ${baseUrl}`, () => {
  it.each(live.map((route) => [`${route.method} ${route.path}`, route] as const))(
    '%s matches its contract schema',
    async (_name, route) => {
      const result = await api({
        method: route.method,
        path: route.path as EndpointPattern,
        params: route.liveExample?.params ?? {},
        query: route.liveExample?.query,
        body: route.liveExample?.body,
        schema: route.schema,
        // Routes come from a heterogeneous registry: their params are checked by buildPath at runtime.
      } as unknown as Parameters<typeof api>[0])

      expect(result, JSON.stringify(failures.at(-1) ?? result)).toMatchObject({ ok: true })
    },
  )

  // P-076 (specs/backend-answer-1230 BR-12): every creator says whether the account was deleted.
  it('GET /api/v1/feed/explore sends deleted on each creator', async () => {
    const feed = await api({
      method: 'GET',
      path: '/api/v1/feed/explore',
      query: { kind: 'POST' },
      schema: paginatedSchema(feedItemSchema),
    })
    if (!feed.ok) throw new Error(JSON.stringify(feed))
    for (const item of feed.data.items) {
      const creator = 'creator' in item.content ? item.content.creator : null
      if (creator) expect(typeof creator.deleted, creator.username).toBe('boolean')
    }
  })

  // P-007 needs a real id: the first post of the feed, asked as the card preview does.
  it('GET /api/v1/posts/:id/comments?limit&replies=false answers only the top level', async () => {
    const feed = await api({
      method: 'GET',
      path: '/api/v1/feed/explore',
      query: { kind: 'POST' },
      schema: paginatedSchema(feedItemSchema),
    })
    if (!feed.ok) throw new Error(JSON.stringify(feed))
    const post = feed.data.items[0]
    if (!post) return

    const comments = await api({
      method: 'GET',
      path: '/api/v1/posts/:id/comments',
      params: { id: post.content.id },
      query: { limit: '2', replies: 'false' },
      schema: commentListSchema,
    })
    if (!comments.ok) throw new Error(JSON.stringify(comments))
    expect(comments.data.items.length).toBeLessThanOrEqual(2)
    for (const comment of comments.data.items) {
      expect(comment.parentCommentId).toBeNull()
      expect(comment.replies).toEqual([])
    }
  })

  // P-012 (adopted 2026-10-18): what a person published and commented, asked by their id.
  it('GET /api/v1/users/:userId/content and /comments answer what a person did', async () => {
    const profile = await api({
      method: 'GET',
      path: '/api/v1/profiles/:identifier',
      params: { identifier: 'maria' },
      schema: profileSchema,
    })
    if (!profile.ok) throw new Error(JSON.stringify(profile))
    const content = await api({
      method: 'GET',
      path: '/api/v1/users/:userId/content',
      params: { userId: profile.data.id },
      query: { kind: 'POST,POLL' },
      schema: paginatedSchema(feedItemSchema),
    })
    expect(content, JSON.stringify(failures.at(-1) ?? content)).toMatchObject({ ok: true })
    const comments = await api({
      method: 'GET',
      path: '/api/v1/users/:userId/comments',
      params: { userId: profile.data.id },
      schema: paginatedSchema(userCommentSchema),
    })
    expect(comments, JSON.stringify(failures.at(-1) ?? comments)).toMatchObject({ ok: true })
  })

  // The investor quiz (E01 § 5.6, specs/investor-quiz): the lists are read item by item, so the
  // route's schema alone would not see an item change. Every item of the three languages, and the
  // same question ids in all of them.
  it('GET /api/v1/quiz answers items with the contract shape in every language', async () => {
    const ids: string[][] = []
    for (const locale of ['es', 'en', 'pt']) {
      const quiz = await api({
        method: 'GET',
        path: '/api/v1/quiz',
        query: { locale },
        schema: quizContentSchema,
      })
      if (!quiz.ok) throw new Error(JSON.stringify(quiz))
      const issues = [
        ...quiz.data.dimensions.map((each) => quizDimensionSchema.safeParse(each)),
        ...quiz.data.questions.map((each) => quizQuestionSchema.safeParse(each)),
        ...quiz.data.investors.map((each) => quizInvestorSchema.safeParse(each)),
      ].flatMap((parsed) => (parsed.success ? [] : parsed.error.issues.map((i) => i.path)))
      expect(issues, locale).toEqual([])
      expect(quiz.data.questions.length, locale).toBeGreaterThan(0)
      ids.push(quiz.data.questions.map((each) => quizQuestionSchema.parse(each).id).sort())
    }
    expect(ids[1]).toEqual(ids[0])
    expect(ids[2]).toEqual(ids[0])
  })

  // P-003 (adopted 2026-10-18): an asset's page with its price, stale or not.
  it('GET /api/v1/assets/:symbol answers the price', async () => {
    const asset = await api({
      method: 'GET',
      path: '/api/v1/assets/:symbol',
      params: { symbol: 'BTC' },
      schema: assetPageSchema,
    })
    expect(asset, JSON.stringify(failures.at(-1) ?? asset)).toMatchObject({ ok: true })
  })

  // P-014 (adopted 2026-10-18): the comments' order and search, on the first post of the feed.
  it('GET /api/v1/posts/:id/comments takes sort=best and q', async () => {
    const feed = await api({
      method: 'GET',
      path: '/api/v1/feed/explore',
      query: { kind: 'POST' },
      schema: paginatedSchema(feedItemSchema),
    })
    if (!feed.ok) throw new Error(JSON.stringify(feed))
    const post = feed.data.items[0]
    if (!post) return
    const queries: Record<string, string>[] = [{ sort: 'best' }, { sort: 'new' }, { q: 'el' }]
    for (const query of queries) {
      const comments = await api({
        method: 'GET',
        path: '/api/v1/posts/:id/comments',
        params: { id: post.content.id },
        query,
        schema: commentListSchema,
      })
      expect(comments, `${JSON.stringify(query)}: ${JSON.stringify(comments)}`).toMatchObject({
        ok: true,
      })
    }
    // A search of 2 to 100 characters (backend answer of 2026-10-13); the front never sends 1.
    const short = await api({
      method: 'GET',
      path: '/api/v1/posts/:id/comments',
      params: { id: post.content.id },
      query: { q: 'a' },
      schema: commentListSchema,
    })
    expect(short).toMatchObject({ ok: false, status: 422 })
  })

  // Adopted 2026-12-23 (specs/backend-answer-1223 BA-14): every widget of #Macro, not only the list.
  it('GET /api/v1/communities/:slug/widgets answers each widget as the editor reads it', async () => {
    const widgets = await api({
      method: 'GET',
      path: '/api/v1/communities/:slug/widgets',
      params: { slug: 'Macro' },
      schema: widgetListSchema,
    })
    if (!widgets.ok) throw new Error(JSON.stringify(failures.at(-1) ?? widgets))
    expect(widgets.data.items.length).toBeGreaterThan(0)
    for (const item of widgets.data.items) {
      const parsed = widgetSchema.safeParse(item)
      expect(parsed.success, JSON.stringify(parsed.error?.issues)).toBe(true)
    }
  })

  // Adopted 2026-10-21 (specs/backend-answer-1020): what can be read without a session.
  it("GET a person's featured, where they publish and their lists (P-017, P-025, P-027)", async () => {
    const profile = await api({
      method: 'GET',
      path: '/api/v1/profiles/:identifier',
      params: { identifier: 'maria' },
      schema: profileSchema,
    })
    if (!profile.ok) throw new Error(JSON.stringify(profile))
    const userId = profile.data.id
    const featured = await api({
      method: 'GET',
      path: '/api/v1/users/:userId/featured',
      params: { userId },
      schema: featuredListSchema,
    })
    if (!featured.ok) throw new Error(JSON.stringify(featured))
    for (const item of featured.data.items)
      expect(featuredSchema.safeParse(item).success).toBe(true)
    const active = await api({
      method: 'GET',
      path: '/api/v1/users/:userId/active-communities',
      params: { userId },
      query: { days: '90', limit: '20' },
      schema: activeCommunitiesSchema,
    })
    if (!active.ok) throw new Error(JSON.stringify(active))
    for (const item of active.data.items) {
      expect(activeCommunitySchema.safeParse(item).success).toBe(true)
    }
    const followers = await api({
      method: 'GET',
      path: '/api/v1/users/:userId/followers',
      params: { userId },
      schema: paginatedSchema(userSummarySchema),
    })
    expect(followers, JSON.stringify(failures.at(-1) ?? followers)).toMatchObject({ ok: true })
    const members = await api({
      method: 'GET',
      path: '/api/v1/communities/:slug/members',
      params: { slug: 'macro' },
      schema: paginatedSchema(communityMemberSchema),
    })
    expect(members, JSON.stringify(failures.at(-1) ?? members)).toMatchObject({ ok: true })
  })

  // BA-10: an asset's community comes from linkedCommunity, which must be there to be read.
  it('GET /api/v1/assets/:symbol brings the community of the asset, by its own slug', async () => {
    const asset = await api({
      method: 'GET',
      path: '/api/v1/assets/:symbol',
      params: { symbol: 'AAPL' },
      schema: assetPageSchema,
    })
    if (!asset.ok) throw new Error(JSON.stringify(asset))
    const slug = asset.data.linkedCommunity?.slug
    if (!slug) return
    const community = await api({
      method: 'GET',
      path: '/api/v1/communities/:slug',
      params: { slug },
      schema: communitySchema,
    })
    expect(community, JSON.stringify(community)).toMatchObject({ ok: true })
  })

  // The answer of 2026-11-25 (specs/backend-answer-1125 BB-18): what can be read without a session.
  it('GET a thesis of the feed with its asset’s price, its author’s count and its number', async () => {
    const feed = await api({
      method: 'GET',
      path: '/api/v1/feed/explore',
      query: { kind: 'THESIS' },
      schema: paginatedSchema(feedItemSchema),
    })
    if (!feed.ok) throw new Error(JSON.stringify(failures.at(-1) ?? feed))
    const thesis = feed.data.items.find((each) => each.kind === 'THESIS')
    if (!thesis || thesis.kind !== 'THESIS') return
    expect(thesisSchema.safeParse(thesis.content).success).toBe(true)
    expect(thesis.content.creator?.resolvedCount).toBeTypeOf('number')
    expect(thesis.content).toHaveProperty('authorSequence')
  })

  it('GET /api/v1/assets?symbols= answers those assets, in that order (P-053)', async () => {
    const assets = await api({
      method: 'GET',
      path: '/api/v1/assets',
      query: { symbols: 'BTC,XAU/USD,brk.b,NOPE' },
      schema: paginatedSchema(assetSchema),
    })
    if (!assets.ok) throw new Error(JSON.stringify(failures.at(-1) ?? assets))
    expect(assets.data.items.map((each) => each.symbol)).toEqual(['BTC', 'XAU/USD', 'BRK.B'])
  })

  it('GET /api/v1/communities?sort=members answers the biggest first (P-052)', async () => {
    const page = await api({
      method: 'GET',
      path: '/api/v1/communities',
      query: { sort: 'members', type: 'SYSTEM_ASSET,SYSTEM_GEO,SYSTEM_CATEGORY,USER_PUBLIC' },
      schema: paginatedSchema(communitySchema),
    })
    if (!page.ok) throw new Error(JSON.stringify(failures.at(-1) ?? page))
    const counts = page.data.items.map((each) => each.memberCount)
    expect(counts).toEqual(counts.toSorted((a, b) => b - a))
    expect(page.data.items.some((each) => each.type === 'PERSONAL_CHANNEL')).toBe(false)
  })

  it('GET /api/v1/communities/BTC still answers, with its new slug btc', async () => {
    const community = await api({
      method: 'GET',
      path: '/api/v1/communities/:slug',
      params: { slug: 'BTC' },
      schema: communitySchema,
    })
    expect(community).toMatchObject({ ok: true, data: { slug: 'btc' } })
  })

  // MVP-193 (specs/search): every item of each list with its own schema, the preview and a page,
  // and an asset's content by its id (the backend asks for the id, not the symbol).
  it('GET /api/v1/search answers the four lists with their shapes', async () => {
    const preview = await api({
      method: 'GET',
      path: '/api/v1/search',
      query: { q: 'b' },
      schema: searchResultSchema,
    })
    if (!preview.ok) throw new Error(JSON.stringify(failures.at(-1) ?? preview))
    const { assets, communities, users, content } = preview.data
    expect(assets.length + communities.length + users.length).toBeGreaterThan(0)
    for (const [items, schema] of [
      [assets, assetSchema],
      [communities, searchCommunitySchema],
      [users, searchUserSchema],
      [content, feedItemSchema],
    ] as const) {
      for (const item of items) expect(schema.safeParse(item).error?.issues).toBeUndefined()
    }
    // One letter never searches content.
    expect(content).toEqual([])

    // Two letters do: the posts must be the feed's items (specs/search SR-18).
    const posts = await api({
      method: 'GET',
      path: '/api/v1/search',
      query: { q: 'btc' },
      schema: searchResultSchema,
    })
    if (!posts.ok) throw new Error(JSON.stringify(failures.at(-1) ?? posts))
    expect(posts.data.content.length).toBeGreaterThan(0)
    for (const item of posts.data.content) {
      expect(feedItemSchema.safeParse(item).error?.issues).toBeUndefined()
    }

    const page = await api({
      method: 'GET',
      path: '/api/v1/search',
      query: { q: 'a', type: 'asset' },
      schema: searchResultSchema,
    })
    if (!page.ok) throw new Error(JSON.stringify(failures.at(-1) ?? page))
    expect(page.data.assets.length).toBeLessThanOrEqual(20)
    expect(page.data.communities).toEqual([])

    const btc = await api({
      method: 'GET',
      path: '/api/v1/assets/:symbol',
      params: { symbol: 'BTC' },
      schema: assetPageSchema,
    })
    if (!btc.ok) throw new Error(JSON.stringify(failures.at(-1) ?? btc))
    const about = await api({
      method: 'GET',
      path: '/api/v1/search',
      query: { type: 'content', asset: btc.data.id },
      schema: searchResultSchema,
    })
    if (!about.ok) throw new Error(JSON.stringify(failures.at(-1) ?? about))
    for (const item of about.data.content) {
      expect(feedItemSchema.safeParse(item).error?.issues).toBeUndefined()
    }
  })
})
