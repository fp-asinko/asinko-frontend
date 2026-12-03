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
const update = {
  id: id(1),
  type: 'THESIS_UPDATE',
  payload: { thesisId: id(3), authorUsername: 'maria' },
  readAt: null,
  createdAt,
}
const argument = {
  id: id(2),
  type: 'COMMENT_REPLY',
  payload: {
    commentId: id(5),
    parentContentType: 'thesis',
    parentContentId: id(3),
    byUsername: 'maria',
  },
  readAt: createdAt,
  createdAt,
}
const pageOf = (...items: unknown[]) => ({ ok: true, data: { items, nextCursor: 'c2' } })
const failure = { ok: false, errorKey: 'api.errors.UNAVAILABLE' }

describe('getNotifications (specs/notifications-center)', () => {
  beforeEach(() => vi.resetAllMocks())

  it('asks for all of them or only the unread, with the cursor', async () => {
    api.apiRequest.mockResolvedValue(pageOf(update))
    expect(await getNotifications('all')).toMatchObject({
      ok: true,
      data: { items: [{ id: id(1), read: false }], nextCursor: 'c2' },
    })
    expect(api.apiRequest.mock.lastCall![0].query).toEqual({})
    await getNotifications('unread', 'c2')
    expect(api.apiRequest.mock.lastCall![0].query).toEqual({ unreadOnly: 'true', cursor: 'c2' })
  })

  it('ignores an unknown type without a report, and reports a broken one (NC-08)', async () => {
    const unknown = { ...update, type: 'NEW_FOLLOWER', payload: {} }
    api.apiRequest.mockResolvedValue(pageOf(unknown, update))
    expect(await getNotifications('all')).toMatchObject({ data: { items: [{ id: id(1) }] } })
    expect(api.dropped).not.toHaveBeenCalled()

    api.apiRequest.mockResolvedValue(pageOf({ ...update, payload: {} }, null, update))
    expect(await getNotifications('all')).toMatchObject({ data: { items: [{ id: id(1) }] } })
    expect(api.dropped).toHaveBeenCalledWith(2, expect.any(Array))
  })

  it('asks which side a thesis’s argument is on, and opens the thesis if that fails (NC-12)', async () => {
    api.apiRequest
      .mockResolvedValueOnce(pageOf(argument, update))
      .mockResolvedValueOnce({ ok: true, data: { side: 'CONTRA' } })
    expect(await getNotifications('all')).toMatchObject({
      data: { items: [{ href: `/thesis/${id(3)}?side=contra#comment-${id(5)}` }, {}] },
    })
    expect(api.apiRequest).toHaveBeenCalledTimes(2)
    expect(api.apiRequest.mock.lastCall![0]).toMatchObject({
      path: '/api/v1/comments/:id',
      params: { id: id(5) },
    })

    api.apiRequest.mockResolvedValueOnce(pageOf(argument)).mockResolvedValueOnce(failure)
    expect(await getNotifications('all')).toMatchObject({
      data: { items: [{ href: `/thesis/${id(3)}#comment-${id(5)}` }] },
    })
  })

  it('does not ask for the side when it comes with the notification (P-056)', async () => {
    const target = {
      kind: 'thesis',
      id: id(3),
      title: null,
      assetSymbol: 'BTC',
      side: 'CONTRA',
      excerpt: null,
    }
    api.apiRequest.mockResolvedValue(pageOf({ ...argument, target }))
    expect(await getNotifications('all')).toMatchObject({
      data: { items: [{ href: `/thesis/${id(3)}?side=contra#comment-${id(5)}`, symbol: 'BTC' }] },
    })
    expect(api.apiRequest).toHaveBeenCalledOnce()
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
