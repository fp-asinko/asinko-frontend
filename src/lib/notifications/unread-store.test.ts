import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  getUnread,
  refreshUnread,
  setOpened,
  setUnread,
  subscribeUnread,
  wasOpened,
} from './unread-store'

const fetched = vi.fn()
let leave: () => void

describe('the unread store (specs/notifications-center § 3)', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    vi.stubGlobal('fetch', fetched.mockReset())
    leave = subscribeUnread(() => {})
    setUnread(3, true)
  })
  afterEach(() => {
    leave()
    vi.useRealTimers()
    vi.unstubAllGlobals()
  })

  it('asks at most once a minute, the server’s own number included', async () => {
    fetched.mockImplementation(async () => Response.json({ count: 5 }))
    await refreshUnread()
    expect(fetched).not.toHaveBeenCalled()
    vi.advanceTimersByTime(60_000)
    await Promise.all([refreshUnread(), refreshUnread()])
    expect(fetched).toHaveBeenCalledOnce()
    expect(getUnread()).toBe(5)
  })

  it('keeps its number when asking fails', async () => {
    vi.advanceTimersByTime(60_000)
    fetched.mockResolvedValue(new Response(null, { status: 503 }))
    await refreshUnread()
    vi.advanceTimersByTime(60_000)
    fetched.mockRejectedValue(new TypeError('offline'))
    await refreshUnread()
    expect(getUnread()).toBe(3)
  })

  it('counts one opened once, and back when it was not saved', () => {
    setOpened('n1', true)
    setOpened('n1', true)
    expect(getUnread()).toBe(2)
    expect(wasOpened('n1')).toBe(true)
    setOpened('n1', false)
    expect(getUnread()).toBe(3)
  })

  it('forgets everything with the last bell: another account may come', () => {
    setOpened('n1', true)
    leave()
    expect(getUnread()).toBeNull()
    expect(wasOpened('n1')).toBe(false)
  })
})
