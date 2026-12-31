import { liveAuthor } from './authors'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { COMMENTS_BY_CONTENT } from '@/mocks/fixtures/comments'
import { POLLS } from '@/mocks/fixtures/polls'
import { POSTS } from '@/mocks/fixtures/posts'
import { MOCK_ROUTES } from '@/mocks/handlers'
import type { MockContext, MockRoute } from '@/mocks/types'
import { DEMO_USER } from '@/mocks/demo-user'
import {
  createCommentAs,
  getCommentTree,
  getCommentsPreview,
  searchComments,
  PREVIEW_FETCH,
  PREVIEW_SIZE,
} from './comments-api'

const state = vi.hoisted(() => ({ routes: [] as readonly MockRoute[] }))

vi.mock('@/lib/api', async () => {
  const { createApiClient } = await import('@/lib/api/create-client')
  const failingFetch = () => Promise.reject(new Error('offline'))
  const { keepValidItems } = await import('@/lib/api/helpers')
  return {
    keepValidItems: (items: unknown[], schema: Parameters<typeof keepValidItems>[1]) =>
      keepValidItems(items, schema, () => {}),
    apiRequest: (request: Parameters<ReturnType<typeof createApiClient>>[0]) =>
      createApiClient({ baseUrl: 'http://mock', fetch: failingFetch, mocks: state.routes })(
        request,
      ),
  }
})

describe('getCommentsPreview', () => {
  beforeEach(() => {
    state.routes = MOCK_ROUTES
  })

  it('returns the first top-level comments of a post, without deleted ones or replies', async () => {
    const post = POSTS[0]!
    const result = await getCommentsPreview({ kind: 'post', id: post.id, locale: 'en' })
    if (!result.ok) throw new Error('expected ok')

    const expected = COMMENTS_BY_CONTENT[post.id]!.filter(
      (comment) => comment.parentCommentId === null && !comment.deleted,
    ).slice(0, PREVIEW_SIZE)
    expect(result.data.map((comment) => comment.id)).toEqual(expected.map((each) => each.id))
    expect(result.data.length).toBeLessThanOrEqual(PREVIEW_SIZE)
    expect(liveAuthor(result.data[0]!.author)?.handle).toMatch(/^@/)
  })

  it.each(['post', 'poll'] as const)(
    'asks the %s for the top level only, with room for deleted ones (BC-04)',
    async (kind) => {
      const queries: Record<string, string>[] = []
      state.routes = MOCK_ROUTES.map((route) =>
        route.path.endsWith('/comments')
          ? {
              ...route,
              handler: (context) => (queries.push(context.query), route.handler(context)),
            }
          : route,
      )
      const id = kind === 'post' ? POSTS[0]!.id : POLLS[0]!.id
      await getCommentsPreview({ kind, id, locale: 'en' })
      expect(queries).toEqual([{ limit: String(PREVIEW_FETCH), replies: 'false' }])
    },
  )

  it('still filters replies and deleted ones when the backend ignores the parameters', async () => {
    const post = POSTS[0]!
    state.routes = MOCK_ROUTES.map((route) =>
      route.path === '/api/v1/posts/:id/comments'
        ? {
            ...route,
            handler: () => ({ status: 200, body: { items: COMMENTS_BY_CONTENT[post.id] } }),
          }
        : route,
    )
    const result = await getCommentsPreview({ kind: 'post', id: post.id, locale: 'en' })
    if (!result.ok) throw new Error('expected ok')
    const roots = COMMENTS_BY_CONTENT[post.id]!.filter((comment) => !comment.deleted)
    expect(result.data.map((comment) => comment.id)).toEqual(roots.map((each) => each.id))
  })

  it('reads the comments of a poll', async () => {
    const result = await getCommentsPreview({ kind: 'poll', id: POLLS[0]!.id, locale: 'en' })
    expect(result.ok).toBe(true)
  })

  it('passes the failure through for a missing post', async () => {
    const result = await getCommentsPreview({
      kind: 'post',
      id: '00000000-0000-4000-8000-00000000ffff',
      locale: 'en',
    })
    expect(result).toMatchObject({ ok: false, code: 'NOT_FOUND' })
  })
})

describe('getCommentTree (specs/post-create-detail PC-14)', () => {
  beforeEach(() => {
    state.routes = MOCK_ROUTES
  })

  it('returns the whole thread, nested, keeping a deleted comment only while it has replies', async () => {
    const post = POSTS[0]!
    const result = await getCommentTree({ kind: 'post', id: post.id })
    if (!result.ok) throw new Error('expected ok')
    expect(result.data.comments.map((each) => each.id)).toEqual(
      COMMENTS_BY_CONTENT[post.id]!.map((each) => each.id),
    )
    const deleted = result.data.comments.find((each) => each.deleted)!
    expect(deleted).toMatchObject({ author: null, body: '' })
    expect(deleted.replies).toHaveLength(1)
    expect(liveAuthor(result.data.comments[0]!.replies[0]!.replies[0]!.author)?.path).toBe(
      '/user/quantsimula',
    )
  })

  it('drops a deleted comment without replies', async () => {
    const post = POSTS[0]!
    const [first] = COMMENTS_BY_CONTENT[post.id]!
    state.routes = MOCK_ROUTES.map((route) =>
      route.path === '/api/v1/posts/:id/comments' && route.method === 'GET'
        ? {
            ...route,
            handler: () => ({
              status: 200,
              body: { items: [{ ...first!, deleted: true, body: '', replies: [], replyCount: 0 }] },
            }),
          }
        : route,
    )
    expect(await getCommentTree({ kind: 'post', id: post.id })).toEqual({
      ok: true,
      data: { comments: [], postAd: null },
    })
  })
})

describe('the ads of a post (specs/ads AD-04 to AD-06, AD-08)', () => {
  beforeEach(() => {
    state.routes = MOCK_ROUTES
  })

  const ad = (id: string, url = 'https://www.etoro.com/') => ({
    id,
    advertiser: { name: 'eToro', logoUrl: null },
    body: null,
    url,
    image: { url: '/mocks/ads/etoro-crypto.jpg', width: 480, height: 320, alt: 'Buy crypto' },
  })
  const withAds = (ads: unknown[]) => {
    const post = POSTS[0]!
    const tree = COMMENTS_BY_CONTENT[post.id]!
    state.routes = MOCK_ROUTES.map((route) =>
      route.path === '/api/v1/posts/:id/comments' && route.method === 'GET' && !route.when
        ? { ...route, handler: () => ({ status: 200, body: { items: tree, ads } }) }
        : route,
    )
    return { post, tree }
  }

  it('puts one under the post and the others after the comment the backend says', async () => {
    const second = COMMENTS_BY_CONTENT[POSTS[0]!.id]![1]!
    const { post } = withAds([
      { afterCommentId: null, ad: ad('00000000-0000-4000-8000-000000031001') },
      { afterCommentId: second.id, ad: ad('00000000-0000-4000-8000-000000031002') },
    ])
    const result = await getCommentTree({ kind: 'post', id: post.id })
    if (!result.ok) throw new Error('expected ok')
    expect(result.data.postAd).toMatchObject({
      kind: 'ad',
      advertiser: 'eToro',
      domain: 'etoro.com',
    })
    expect(result.data.comments[1]!.ad?.id).toBe('00000000-0000-4000-8000-000000031002')
    expect(result.data.comments[0]!.ad).toBeUndefined()
  })

  it('leaves out a malformed ad, one with a link that is not http(s), and one for no comment', async () => {
    const { post } = withAds([
      { afterCommentId: null, ad: { id: 'nope' } },
      {
        afterCommentId: null,
        ad: ad('00000000-0000-4000-8000-000000031003', 'javascript:alert(1)'),
      },
      {
        afterCommentId: '00000000-0000-4000-8000-0000000fffff',
        ad: ad('00000000-0000-4000-8000-000000031004'),
      },
    ])
    const result = await getCommentTree({ kind: 'post', id: post.id })
    if (!result.ok) throw new Error('expected ok')
    expect(result.data.postAd).toBeNull()
    expect(result.data.comments.some((each) => each.ad)).toBe(false)
  })

  it('carries the mock ads only in the whole tree, never in a search (AD-05)', async () => {
    const post = POSTS[0]!
    const tree = await getCommentTree({ kind: 'post', id: post.id })
    if (!tree.ok) throw new Error('expected ok')
    expect(tree.data.postAd?.kind).toBe('ad')
    const found = await searchComments({ kind: 'post', id: post.id }, 'flows')
    if (!found.ok) throw new Error('expected ok')
    expect(found.data.some((each) => each.ad)).toBe(false)
  })
})

describe('sorted and searched (specs/post-detail-refresh P-014)', () => {
  beforeEach(() => {
    state.routes = MOCK_ROUTES
  })
  const debate = POSTS[2]!.id

  it('asks the backend for the order: every level comes sorted', async () => {
    const result = await getCommentTree({ kind: 'post', id: debate }, 'top')
    if (!result.ok) throw new Error('expected ok')
    const scores = result.data.comments.map((each) => each.score)
    expect(scores).toEqual([...scores].sort((a, b) => b - a))
  })

  it('finds comments of any level in a flat list, without replies', async () => {
    const result = await searchComments({ kind: 'post', id: debate }, 'blobs')
    if (!result.ok) throw new Error('expected ok')
    expect(result.data).toHaveLength(2)
    expect(result.data.every((each) => each.replies.length === 0)).toBe(true)
    expect(liveAuthor(result.data[0]!.author)?.handle).toBe('@quantsimula')
  })

  it("searches a poll's comments on its own path, its tree too (specs/poll-create PL-17)", async () => {
    const poll = POLLS.find((each) => (COMMENTS_BY_CONTENT[each.id] ?? []).length > 0)!
    const tree = await getCommentTree({ kind: 'poll', id: poll.id }, 'top')
    if (!tree.ok) throw new Error('expected ok')
    const word = tree.data.comments[0]!.body.split(/\s+/).find((each) => each.length > 3)!
    const found = await searchComments({ kind: 'poll', id: poll.id }, word)
    if (!found.ok) throw new Error('expected ok')
    expect(found.data.length).toBeGreaterThan(0)
    expect(found.data.every((each) => each.body.toLowerCase().includes(word.toLowerCase()))).toBe(
      true,
    )
  })
})

describe('createCommentAs (PC-15)', () => {
  beforeEach(() => {
    state.routes = MOCK_ROUTES
  })

  it('comments as the session user and answers the new id', async () => {
    const result = await createCommentAs(DEMO_USER.id, {
      target: { kind: 'post', id: POSTS[0]!.id },
      parentCommentId: null,
      body: 'Agree',
    })
    expect(result).toMatchObject({ ok: true, data: { id: expect.any(String) } })
  })

  it("shows a comment written on a poll in the poll's tree (specs/poll-create PL-17)", async () => {
    const target = { kind: 'poll', id: POLLS[0]!.id } as const
    const created = await createCommentAs(DEMO_USER.id, {
      target,
      parentCommentId: null,
      body: 'I voted the middle one',
    })
    if (!created.ok) throw new Error('expected ok')
    const tree = await getCommentTree(target)
    if (!tree.ok) throw new Error('expected ok')
    expect(tree.data.comments.map((each) => each.id)).toContain(created.data.id)
  })

  it('takes the new comment as the backend answers it: without `replies` (bug, 2026-10-24)', async () => {
    // asinko-app dev, serializeOne: the created comment has no `replies` key (lists always do).
    const created = {
      id: '00000000-0000-4000-8000-0000000c0001',
      author: { id: DEMO_USER.id, username: 'demo', avatarUrl: null, accuracyRate: null },
      body: 'prueba',
      parentCommentId: null,
      side: null,
      score: 0,
      viewerVote: null,
      replyCount: 0,
      editedAt: null,
      deleted: false,
      createdAt: '2026-10-24T10:00:00.000Z',
    }
    state.routes = MOCK_ROUTES.map((route) =>
      route.method === 'POST' && route.path === '/api/v1/posts/:id/comments'
        ? { ...route, handler: () => ({ status: 201, body: created }) }
        : route,
    )
    const result = await createCommentAs(DEMO_USER.id, {
      target: { kind: 'post', id: POSTS[0]!.id },
      parentCommentId: null,
      body: 'prueba',
    })
    expect(result).toEqual({ ok: true, data: { id: created.id } })
  })

  it('passes the backend failure through', async () => {
    expect(
      await createCommentAs('someone-else', {
        target: { kind: 'post', id: POSTS[0]!.id },
        parentCommentId: null,
        body: 'Agree',
      }),
    ).toMatchObject({ ok: false, code: 'USER_MISMATCH' })
  })
})

describe('a thesis’s arguments (specs/thesis-arguments § 2)', () => {
  const THESIS = '00000000-0000-4000-8000-000000009001'
  const seen: { path: string; query: Record<string, string>; body: unknown }[] = []
  const comment = {
    id: '00000000-0000-4000-8000-0000000c0002',
    author: { id: DEMO_USER.id, username: 'demo', avatarUrl: null, accuracyRate: null },
    body: 'Flows say so.',
    parentCommentId: null,
    side: 'CONTRA',
    score: 0,
    viewerVote: null,
    replyCount: 0,
    editedAt: null,
    deleted: false,
    createdAt: '2026-11-03T10:00:00.000Z',
  }
  beforeEach(() => {
    seen.length = 0
    state.routes = [
      {
        method: 'GET',
        path: '/api/v1/theses/:id/comments',
        kind: 'contract',
        implemented: true,
        schema: {} as never,
        example: { params: {}, query: {}, body: undefined },
        handler: ({ query }: MockContext) => {
          seen.push({ path: 'GET', query, body: undefined })
          return { status: 200, body: { items: [{ ...comment, replies: [] }] } }
        },
      },
      {
        method: 'POST',
        path: '/api/v1/theses/:id/comments',
        kind: 'contract',
        implemented: true,
        schema: {} as never,
        example: { params: {}, query: {}, body: undefined },
        handler: ({ query, body }: MockContext) => {
          seen.push({ path: 'POST', query, body })
          return { status: 201, body: comment }
        },
      },
    ] as unknown as readonly MockRoute[]
  })

  it('reads one side of a thesis, with its order', async () => {
    const result = await getCommentTree({ kind: 'thesis', id: THESIS, side: 'CONTRA' }, 'new')
    expect(result).toMatchObject({ ok: true, data: { comments: [{ body: 'Flows say so.' }] } })
    expect(seen[0]!.query).toEqual({ side: 'CONTRA', sort: 'new' })
  })

  it('writes on the side of its target, a reply too', async () => {
    await createCommentAs(DEMO_USER.id, {
      target: { kind: 'thesis', id: THESIS, side: 'PRO' },
      parentCommentId: '00000000-0000-4000-8000-0000000c0003',
      body: 'Agree',
    })
    expect(seen[0]!.body).toEqual({
      userId: DEMO_USER.id,
      body: 'Agree',
      parentCommentId: '00000000-0000-4000-8000-0000000c0003',
      side: 'PRO',
    })
  })
})
