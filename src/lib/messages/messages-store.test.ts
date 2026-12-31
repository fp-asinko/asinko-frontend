import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  CLOSED_EVERY_MS,
  closeMessages,
  getMessagesState,
  isBlockedHere,
  OPEN_EVERY_MS,
  openMessages,
  setMessagesUnread,
  startMessagesPolling,
  rememberBlocked,
  subscribeMessages,
  takeTarget,
} from './messages-store'

const fetched = vi.fn()
const answer =
  (count: number, messages = count) =>
  async () =>
    Response.json({ count, messages, requests: 0 })
/** Lets the pending fetch and its json() resolve. */
const settle = async () => {
  for (let i = 0; i < 5; i++) await Promise.resolve()
}
let stop: () => void
let hidden = false

describe('the messages store (DM-02, DM-03, DM-27)', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    hidden = false
    vi.spyOn(document, 'hidden', 'get').mockImplementation(() => hidden)
    vi.stubGlobal('fetch', fetched.mockReset().mockImplementation(answer(2)))
    stop = startMessagesPolling()
  })
  afterEach(() => {
    stop()
    vi.useRealTimers()
    vi.unstubAllGlobals()
    vi.restoreAllMocks()
  })

  it('asks at once, then every 60 s closed and every 5 s open', async () => {
    await settle()
    expect(fetched).toHaveBeenCalledOnce()
    expect(getMessagesState().unread).toEqual({ count: 2, messages: 2, requests: 0 })

    await vi.advanceTimersByTimeAsync(CLOSED_EVERY_MS - 1)
    expect(fetched).toHaveBeenCalledOnce()
    await vi.advanceTimersByTimeAsync(1)
    expect(fetched).toHaveBeenCalledTimes(2)

    openMessages()
    await settle()
    const asked = fetched.mock.calls.length
    await vi.advanceTimersByTimeAsync(OPEN_EVERY_MS)
    expect(fetched).toHaveBeenCalledTimes(asked + 1)

    closeMessages()
    await vi.advanceTimersByTimeAsync(OPEN_EVERY_MS)
    expect(fetched).toHaveBeenCalledTimes(asked + 1)
  })

  it('never asks with the tab hidden, and asks when it comes back', async () => {
    await settle()
    hidden = true
    await vi.advanceTimersByTimeAsync(CLOSED_EVERY_MS * 3)
    expect(fetched).toHaveBeenCalledOnce()
    hidden = false
    document.dispatchEvent(new Event('visibilitychange'))
    await settle()
    expect(fetched).toHaveBeenCalledTimes(2)
  })

  it('keeps its number when asking fails', async () => {
    await settle()
    fetched.mockResolvedValue(new Response(null, { status: 503 }))
    await vi.advanceTimersByTimeAsync(CLOSED_EVERY_MS)
    fetched.mockRejectedValue(new TypeError('offline'))
    await vi.advanceTimersByTimeAsync(CLOSED_EVERY_MS)
    expect(getMessagesState().unread).toEqual({ count: 2, messages: 2, requests: 0 })
  })

  it('polls once for both launchers, and forgets everything when the last goes', async () => {
    const second = startMessagesPolling()
    await settle()
    expect(fetched).toHaveBeenCalledOnce()
    second()
    await vi.advanceTimersByTimeAsync(CLOSED_EVERY_MS)
    expect(fetched).toHaveBeenCalledTimes(2)
    stop()
    expect(getMessagesState().unread).toBeNull()
    await vi.advanceTimersByTimeAsync(CLOSED_EVERY_MS)
    expect(fetched).toHaveBeenCalledTimes(2)
    stop = startMessagesPolling()
  })

  it('opens toward someone once, and tells its listeners', () => {
    const listener = vi.fn()
    const leave = subscribeMessages(listener)
    const target = { userId: 'u2', username: 'maria', displayName: null, avatarUrl: null }
    openMessages(target)
    expect(getMessagesState()).toMatchObject({ open: true, requested: true })
    expect(takeTarget()).toEqual(target)
    expect(takeTarget()).toBeNull()
    setMessagesUnread({ count: -1, messages: 3, requests: 1 })
    expect(getMessagesState().unread).toEqual({ count: 0, messages: 3, requests: 1 })
    expect(listener).toHaveBeenCalled()
    leave()
  })

  it('remembers who was blocked in this visit, and forgets on logging out (DNM-2)', () => {
    const someone = '00000000-0000-4000-8000-000000000099'
    expect(isBlockedHere(someone)).toBe(false)
    rememberBlocked(someone)
    expect(isBlockedHere(someone)).toBe(true)
    stop()
    expect(isBlockedHere(someone)).toBe(false)
    stop = startMessagesPolling()
  })
})
