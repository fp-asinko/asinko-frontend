// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { answerMessagesUnread } from './answer-messages-unread'

const deps = vi.hoisted(() => ({ getViewer: vi.fn(), getMessagesUnread: vi.fn() }))
vi.mock('@/lib/session', () => ({ getViewer: deps.getViewer }))
vi.mock('./messages-api', () => ({ getMessagesUnread: deps.getMessagesUnread }))

describe('answerMessagesUnread (DM-02, DM-03)', () => {
  beforeEach(() => vi.resetAllMocks())

  it('counts conversations with something unread plus the requests, never cached', async () => {
    deps.getViewer.mockResolvedValue({ id: 'u1' })
    deps.getMessagesUnread.mockResolvedValue({
      ok: true,
      data: { conversations: 2, messages: 5, requests: 1 },
    })
    const response = await answerMessagesUnread()
    expect(await response.json()).toEqual({ count: 3, messages: 5, requests: 1 })
    expect(response.headers.get('cache-control')).toBe('private, no-store')
  })

  it('answers zeros without a session, without asking', async () => {
    deps.getViewer.mockResolvedValue(null)
    expect(await (await answerMessagesUnread()).json()).toEqual({
      count: 0,
      messages: 0,
      requests: 0,
    })
    expect(deps.getMessagesUnread).not.toHaveBeenCalled()
  })

  it('answers 503 when the backend fails', async () => {
    deps.getViewer.mockResolvedValue({ id: 'u1' })
    deps.getMessagesUnread.mockResolvedValue({ ok: false })
    expect((await answerMessagesUnread()).status).toBe(503)
  })
})
