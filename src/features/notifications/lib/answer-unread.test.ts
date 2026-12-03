// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { answerUnread } from './answer-unread'

const deps = vi.hoisted(() => ({ getViewer: vi.fn(), getUnreadCount: vi.fn() }))
vi.mock('@/lib/session', () => ({ getViewer: deps.getViewer }))
vi.mock('./notifications-api', () => ({ getUnreadCount: deps.getUnreadCount }))

describe('answerUnread (specs/notifications-center § 3)', () => {
  beforeEach(() => vi.resetAllMocks())

  it('answers the viewer’s number, never cached', async () => {
    deps.getViewer.mockResolvedValue({ id: 'u1' })
    deps.getUnreadCount.mockResolvedValue({ ok: true, data: 4 })
    const response = await answerUnread()
    expect(await response.json()).toEqual({ count: 4 })
    expect(response.headers.get('cache-control')).toBe('private, no-store')
  })

  it('answers 0 without a session, without asking', async () => {
    deps.getViewer.mockResolvedValue(null)
    expect(await (await answerUnread()).json()).toEqual({ count: 0 })
    expect(deps.getUnreadCount).not.toHaveBeenCalled()
  })

  it('answers 503 when the backend fails', async () => {
    deps.getViewer.mockResolvedValue({ id: 'u1' })
    deps.getUnreadCount.mockResolvedValue({ ok: false })
    expect((await answerUnread()).status).toBe(503)
  })
})
