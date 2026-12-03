// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { loadNotifications } from './load-notifications.action'
import { markAllRead } from './mark-all-read.action'
import { markRead } from './mark-read.action'

const deps = vi.hoisted(() => ({
  getViewer: vi.fn(),
  getNotifications: vi.fn(),
  markReadAs: vi.fn(),
  markAllReadAs: vi.fn(),
}))
vi.mock('@/lib/session', () => ({ getViewer: deps.getViewer }))
vi.mock('../lib/notifications-api', () => deps)

const ID = '00000000-0000-4000-8000-000000000101'
const INVALID = { ok: false, error: 'api.errors.INVALID' }
const GUEST = { ok: false, error: 'api.errors.UNAUTHENTICATED' }
const failure = { ok: false, errorKey: 'api.errors.UNAVAILABLE' }
const FAILED = { ok: false, error: 'api.errors.UNAVAILABLE' }
const done = { ok: true, data: null }

describe('the notifications actions (NC-13 to NC-15)', () => {
  beforeEach(() => {
    vi.resetAllMocks()
    deps.getViewer.mockResolvedValue({ id: 'u1', username: 'maria' })
  })

  it('marks one as the session’s user', async () => {
    deps.markReadAs.mockResolvedValue(done)
    expect(await markRead(ID)).toEqual(done)
    expect(deps.markReadAs).toHaveBeenCalledWith('u1', ID)
    deps.markReadAs.mockResolvedValue(failure)
    expect(await markRead(ID)).toEqual(FAILED)
  })

  it('marks all as the session’s user', async () => {
    deps.markAllReadAs.mockResolvedValue(failure)
    expect(await markAllRead()).toEqual(FAILED)
    deps.markAllReadAs.mockResolvedValue(done)
    expect(await markAllRead()).toEqual(done)
    expect(deps.markAllReadAs).toHaveBeenCalledWith('u1')
  })

  it('answers the first page, or the next one, of the filter', async () => {
    const data = { items: [], nextCursor: null }
    deps.getNotifications.mockResolvedValue({ ok: true, data })
    expect(await loadNotifications({ filter: 'all' })).toEqual({ ok: true, data })
    expect(deps.getNotifications).toHaveBeenLastCalledWith('all', undefined)
    await loadNotifications({ filter: 'unread', cursor: 'c2' })
    expect(deps.getNotifications).toHaveBeenLastCalledWith('unread', 'c2')
    deps.getNotifications.mockResolvedValue(failure)
    expect(await loadNotifications({ filter: 'all' })).toEqual(FAILED)
  })

  it('refuses bad input before anything', async () => {
    expect(await markRead('nope')).toEqual(INVALID)
    for (const raw of [null, { filter: 'x' }, { cursor: 'c2' }, { filter: 'all', cursor: '' }]) {
      expect(await loadNotifications(raw)).toEqual(INVALID)
    }
    expect(deps.getViewer).not.toHaveBeenCalled()
  })

  it('refuses everything without a session', async () => {
    deps.getViewer.mockResolvedValue(null)
    expect(await markRead(ID)).toEqual(GUEST)
    expect(await markAllRead()).toEqual(GUEST)
    expect(await loadNotifications({ filter: 'all' })).toEqual(GUEST)
    expect(deps.markReadAs).not.toHaveBeenCalled()
  })
})
