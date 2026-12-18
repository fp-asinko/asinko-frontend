// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { getNotifications, getUnreadCount, markAllReadAs, markReadAs } from './notifications-api'

const api = vi.hoisted(() => ({
  apiRequest: vi.fn(),
  invalidInput: (endpoint: string) => ({ ok: false, code: 'INVALID', endpoint }),
  dropped: vi.fn(),
}))
vi.mock('@/lib/api', async () => {
  const { keepValidItems } = await import('@/lib/api/helpers')
  return {
    ...api,
    keepValidItems: (items: unknown[], schema: never) => keepValidItems(items, schema, api.dropped),
  }
})

const id = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`
const createdAt = '2026-12-01T10:00:00.000Z'
/** What every item brings since P-056 and A2 (specs/backend-answer-1210). */
const shape = { createdAt, updatedAt: createdAt, actor: null, actors: [], count: 1 }
const thesisTarget = {
  kind: 'thesis',
  id: id(3),
  title: null,
  assetSymbol: 'BTC',
  side: 'CONTRA',
  excerpt: null,
}
const resolved = {
  ...shape,
  id: id(1),
  type: 'THESIS_RESOLVED',
  payload: { thesisId: id(3), state: 'CORRECT' },
  readAt: null,
  target: { ...thesisTarget, side: null },
}
const argument = {
  ...shape,
  id: id(2),
  type: 'COMMENT_REPLY',
  payload: {
    commentId: id(5),
    parentContentType: 'thesis',
    parentContentId: id(3),
    byUsername: 'maria',
  },
  readAt: createdAt,
  target: thesisTarget,
}
const pageOf = (...items: unknown[]) => ({ ok: true, data: { items, nextCursor: 'c2' } })
const failure = { ok: false, errorKey: 'api.errors.UNAVAILABLE' }

describe('getNotifications (specs/notifications-center)', () => {
  beforeEach(() => vi.resetAllMocks())

  it('asks for all of them or only the unread, with the cursor', async () => {
    api.apiRequest.mockResolvedValue(pageOf(resolved))
    expect(await getNotifications('all')).toMatchObject({
      ok: true,
      data: { items: [{ id: id(1), read: false }], nextCursor: 'c2' },
    })
    expect(api.apiRequest.mock.lastCall![0].query).toEqual({})
    await getNotifications('unread', 'c2')
    expect(api.apiRequest.mock.lastCall![0].query).toEqual({ unreadOnly: 'true', cursor: 'c2' })
  })

  it('ignores an unknown type without a report, and reports a broken one (NC-08)', async () => {
    const unknown = { ...resolved, type: 'DIRECT_MESSAGE', payload: {} }
    api.apiRequest.mockResolvedValue(pageOf(unknown, resolved))
    expect(await getNotifications('all')).toMatchObject({ data: { items: [{ id: id(1) }] } })
    expect(api.dropped).not.toHaveBeenCalled()

    api.apiRequest.mockResolvedValue(pageOf({ ...resolved, payload: {} }, null, resolved))
    expect(await getNotifications('all')).toMatchObject({ data: { items: [{ id: id(1) }] } })
    expect(api.dropped).toHaveBeenCalledWith(2, expect.any(Array))
  })

  it('ignores the two types the backend is taking away, without a report (backend-answer-1215 BA-06)', async () => {
    const update = {
      ...resolved,
      id: id(6),
      type: 'THESIS_UPDATE',
      payload: { thesisId: id(3), authorUsername: 'maria' },
    }
    const followed = { ...resolved, id: id(7), type: 'FOLLOWED_THESIS_RESOLVED' }
    api.apiRequest.mockResolvedValue(pageOf(update, followed, resolved))
    expect(await getNotifications('all')).toMatchObject({ data: { items: [{ id: id(1) }] } })
    expect(api.dropped).not.toHaveBeenCalled()
  })

  it('takes a thesis’s votes, and reports a broken one (backend-answer-1217 TV-01)', async () => {
    const votes = {
      ...resolved,
      id: id(8),
      type: 'THESIS_VOTE',
      payload: { threshold: 5, metric: 'VOTES', contentType: 'thesis', contentId: id(3) },
    }
    api.apiRequest.mockResolvedValue(pageOf(votes, resolved))
    expect(await getNotifications('all')).toMatchObject({
      data: { items: [{ id: id(8), kind: 'thesisVote' }, { id: id(1) }] },
    })
    expect(api.dropped).not.toHaveBeenCalled()

    const broken = { ...votes, payload: { ...votes.payload, metric: 'UPVOTES' } }
    api.apiRequest.mockResolvedValue(pageOf(broken, resolved))
    expect(await getNotifications('all')).toMatchObject({ data: { items: [{ id: id(1) }] } })
    expect(api.dropped).toHaveBeenCalledWith(1, expect.any(Array))
  })

  it('takes the side of a thesis’s argument from its target, without asking (BN-03)', async () => {
    api.apiRequest.mockResolvedValue(pageOf(argument, resolved))
    expect(await getNotifications('all')).toMatchObject({
      data: {
        items: [
          { href: `/thesis/${id(3)}?side=contra#comment-${id(5)}`, symbol: 'BTC' },
          { href: `/thesis/${id(3)}` },
        ],
      },
    })
    expect(api.apiRequest).toHaveBeenCalledOnce()
  })

  it('does not ask a post’s title it brings (BN-03)', async () => {
    const titled = { kind: 'post', id: id(3), title: 'NVIDIA: ¿cara?', assetSymbol: null }
    const reply = {
      ...argument,
      payload: { ...argument.payload, parentContentType: 'post' },
      target: { ...titled, side: null, excerpt: null },
    }
    api.apiRequest.mockResolvedValue(pageOf(reply))
    expect(await getNotifications('all')).toMatchObject({
      data: { items: [{ href: `/post/${id(3)}/nvidia-cara#comment-${id(5)}` }] },
    })
    expect(api.apiRequest).toHaveBeenCalledOnce()
  })

  it('asks a Thought’s text once, since its target has no title (NC-12)', async () => {
    const reply = (n: number) => ({
      ...argument,
      id: id(n),
      payload: { ...argument.payload, commentId: id(n + 10), parentContentType: 'post' },
      target: { ...thesisTarget, kind: 'post', assetSymbol: null, side: null },
    })
    api.apiRequest
      .mockResolvedValueOnce(pageOf(reply(6), reply(7)))
      .mockResolvedValueOnce({ ok: true, data: { type: 'THOUGHT', title: '', body: 'Fed pivots' } })
    expect(await getNotifications('all')).toMatchObject({
      data: {
        items: [
          { href: `/post/${id(3)}/fed-pivots#comment-${id(16)}` },
          { href: `/post/${id(3)}/fed-pivots#comment-${id(17)}` },
        ],
      },
    })
    expect(api.apiRequest).toHaveBeenCalledTimes(2)
    expect(api.apiRequest.mock.lastCall![0]).toMatchObject({
      path: '/api/v1/posts/:id',
      params: { id: id(3) },
    })

    // Without the post, /post/{id} still opens it.
    api.apiRequest.mockResolvedValueOnce(pageOf(reply(6))).mockResolvedValueOnce(failure)
    expect(await getNotifications('all')).toMatchObject({
      data: { items: [{ href: `/post/${id(3)}#comment-${id(16)}` }] },
    })
  })

  it('refuses a bad cursor before the request, and passes a failure', async () => {
    expect(await getNotifications('all', 'a b')).toMatchObject({ ok: false, code: 'INVALID' })
    expect(api.apiRequest).not.toHaveBeenCalled()
    api.apiRequest.mockResolvedValue(failure)
    expect(await getNotifications('all')).toBe(failure)
  })
})

describe('the count and the marks', () => {
  beforeEach(() => vi.resetAllMocks())

  it('answers how many are unread', async () => {
    api.apiRequest.mockResolvedValueOnce({ ok: true, data: { count: 4 } })
    expect(await getUnreadCount()).toEqual({ ok: true, data: 4 })
    api.apiRequest.mockResolvedValueOnce(failure)
    expect(await getUnreadCount()).toBe(failure)
  })

  it('marks one or all for that user (NC-15)', async () => {
    api.apiRequest.mockResolvedValue({ ok: true, data: {} })
    expect(await markReadAs(id(9), id(1))).toEqual({ ok: true, data: null })
    expect(api.apiRequest.mock.lastCall![0]).toMatchObject({
      method: 'PUT',
      params: { id: id(1) },
      body: { userId: id(9) },
    })
    expect(await markAllReadAs(id(9))).toEqual({ ok: true, data: null })
    expect(api.apiRequest.mock.lastCall![0]).toMatchObject({ body: { userId: id(9) } })
    api.apiRequest.mockResolvedValue(failure)
    expect(await markReadAs(id(9), id(1))).toBe(failure)
    expect(await markAllReadAs(id(9))).toBe(failure)
  })
})
