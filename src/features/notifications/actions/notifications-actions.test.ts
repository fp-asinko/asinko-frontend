// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { loadMoreNotifications } from './load-more-notifications.action'
import { markAllRead } from './mark-all-read.action'
import { markRead } from './mark-read.action'

const deps = vi.hoisted(() => ({
  getViewer: vi.fn(),
  getNotifications: vi.fn(),
  markReadAs: vi.fn(),
  markAllReadAs: vi.fn(),
  setRequestLocale: vi.fn(),
  revalidatePath: vi.fn(),
}))
vi.mock('@/lib/session', () => ({ getViewer: deps.getViewer }))
vi.mock('../lib/notifications-api', () => deps)
vi.mock('next-intl/server', () => ({ setRequestLocale: deps.setRequestLocale }))
vi.mock('next/cache', () => ({ revalidatePath: deps.revalidatePath }))
vi.mock('../components/notification-rows', () => ({ NotificationRows: () => null }))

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

  it('marks all, and renders the page again only when it worked', async () => {
    deps.markAllReadAs.mockResolvedValue(failure)
    expect(await markAllRead()).toEqual(FAILED)
    expect(deps.revalidatePath).not.toHaveBeenCalled()
    deps.markAllReadAs.mockResolvedValue(done)
    expect(await markAllRead()).toEqual(done)
    expect(deps.markAllReadAs).toHaveBeenCalledWith('u1')
    expect(deps.revalidatePath).toHaveBeenCalledOnce()
  })

  it('renders the next page in the asked locale', async () => {
    deps.getNotifications.mockResolvedValue({ ok: true, data: { items: [{}], nextCursor: null } })
    const input = { filter: 'unread', cursor: 'c2', locale: 'es' }
    expect(await loadMoreNotifications(input)).toMatchObject({
      ok: true,
      data: { count: 1, nextCursor: null },
    })
    expect(deps.setRequestLocale).toHaveBeenCalledWith('es')
    expect(deps.getNotifications).toHaveBeenCalledWith('unread', 'c2')
    deps.getNotifications.mockResolvedValue(failure)
    expect(await loadMoreNotifications(input)).toEqual(FAILED)
  })

  it('refuses bad input before anything', async () => {
    expect(await markRead('nope')).toEqual(INVALID)
    for (const raw of [null, { filter: 'x', cursor: 'c', locale: 'en' }, { filter: 'all' }]) {
      expect(await loadMoreNotifications(raw)).toEqual(INVALID)
    }
    expect(deps.getViewer).not.toHaveBeenCalled()
  })

  it('refuses everything without a session', async () => {
    deps.getViewer.mockResolvedValue(null)
    expect(await markRead(ID)).toEqual(GUEST)
    expect(await markAllRead()).toEqual(GUEST)
    expect(await loadMoreNotifications({ filter: 'all', cursor: 'c', locale: 'en' })).toEqual(GUEST)
    expect(deps.markReadAs).not.toHaveBeenCalled()
  })
})
