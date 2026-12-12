import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { setUnread, subscribeUnread } from '@/lib/notifications/unread-store'
import { renderWithIntl } from '@/test/render-with-intl'
import { NotificationsBell } from './notifications-bell'
import { NotificationsPanel } from './notifications-panel'

vi.mock('@/i18n/navigation', () => import('@/test/navigation-mock'))
const actions = vi.hoisted(() => ({ loadNotifications: vi.fn(), markAllRead: vi.fn() }))
vi.mock('../actions/load-notifications.action', () => ({
  loadNotifications: actions.loadNotifications,
}))
vi.mock('../actions/mark-all-read.action', () => ({ markAllRead: actions.markAllRead }))
vi.mock('../actions/mark-read.action', () => ({ markRead: vi.fn(async () => ({ ok: true })) }))
// The preferences travel with the panel (specs/notification-settings): their actions too.
vi.mock('../actions/load-preferences.action', () => ({ loadPreferences: vi.fn() }))
vi.mock('../actions/set-preference.action', () => ({ setPreference: vi.fn() }))

const item = (id: string, username: string) => ({
  id,
  kind: 'reply' as const,
  actor: { username, avatarUrl: null },
  others: [],
  count: 1,
  symbol: null,
  price: null,
  milestone: null,
  detail: null,
  href: `#${id}`,
  read: true,
  at: '2026-11-30T10:00:00.000Z',
})
/** A page of one notification, by someone named as what the test looks for. */
const page = (username: string | null, nextCursor: string | null = null) => ({
  ok: true,
  data: { items: username ? [item(username, username)] : [], nextCursor },
})

let leave: () => void
beforeEach(() => {
  vi.resetAllMocks()
  leave = subscribeUnread(() => {})
  setUnread(2)
})
afterEach(() => leave())

describe('NotificationsPanel (specs/notifications-center)', () => {
  it('asks for the first page, then the next ones of the same filter (NC-05, NC-09)', async () => {
    actions.loadNotifications
      .mockResolvedValueOnce(page('first', 'c2'))
      .mockResolvedValueOnce(page('second'))
      .mockResolvedValueOnce(page('unread_one'))
    renderWithIntl(<NotificationsPanel onLeave={vi.fn()} />)
    expect(await screen.findByText('@first')).toBeInTheDocument()
    expect(actions.loadNotifications).toHaveBeenLastCalledWith({ filter: 'all' })
    await userEvent.click(screen.getByRole('button', { name: 'Load more' }))
    expect(await screen.findByText('@second')).toBeInTheDocument()
    expect(actions.loadNotifications).toHaveBeenLastCalledWith({
      filter: 'all',
      cursor: 'c2',
    })

    await userEvent.click(screen.getByRole('button', { name: 'Unread' }))
    expect(screen.getByRole('button', { name: 'Unread' })).toHaveAttribute('aria-pressed', 'true')
    expect(await screen.findByText('@unread_one')).toBeInTheDocument()
    expect(actions.loadNotifications).toHaveBeenLastCalledWith({ filter: 'unread' })
  })

  it('says each filter’s empty state (NC-10)', async () => {
    actions.loadNotifications.mockResolvedValue(page(null))
    renderWithIntl(<NotificationsPanel onLeave={vi.fn()} />)
    expect(await screen.findByText('No notifications yet')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Unread' }))
    expect(await screen.findByText('You’re all caught up')).toBeInTheDocument()
  })

  it.each([
    ['an error', () => Promise.resolve({ ok: false, error: 'api.errors.UNAVAILABLE' })],
    ['no connection', () => Promise.reject(new Error('offline'))],
  ])('says %s and tries again (NC-10)', async (_name, answer) => {
    actions.loadNotifications.mockImplementationOnce(answer).mockResolvedValue(page('back'))
    renderWithIntl(<NotificationsPanel onLeave={vi.fn()} />)
    expect(await screen.findByText('Could not load your notifications')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Try again' }))
    expect(await screen.findByText('@back')).toBeInTheDocument()
  })

  it('offers "Mark all as read" only with something unread (NC-14)', async () => {
    actions.loadNotifications.mockResolvedValue(page('one'))
    renderWithIntl(<NotificationsPanel onLeave={vi.fn()} />)
    expect(screen.getByRole('button', { name: 'Mark all as read' })).toBeInTheDocument()
    await screen.findByText('@one')
    setUnread(0)
    expect(await screen.findByText('@one')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Mark all as read' })).toBeNull()
  })
})

describe('NotificationsBell (NC-01)', () => {
  it('opens the panel from the right, and gives the focus back when it closes', async () => {
    actions.loadNotifications.mockResolvedValue(page('one'))
    renderWithIntl(<NotificationsBell variant="bar" name="Notifications" label="Notif" />)
    const bell = screen.getByRole('button', { name: 'Notifications' })
    expect(bell).toHaveTextContent('Notif')
    await userEvent.click(bell)
    const panel = await screen.findByRole('dialog', { name: 'Notifications' })
    expect(bell).toHaveAttribute('aria-expanded', 'true')
    expect(await screen.findByText('@one')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Close notifications' }))
    await vi.waitFor(() => expect(panel).not.toBeInTheDocument())
    expect(bell).toHaveFocus()
  })
})
