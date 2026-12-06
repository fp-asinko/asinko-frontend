import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { getUnread, setUnread, subscribeUnread } from '@/lib/notifications/unread-store'
import { renderWithIntl } from '@/test/render-with-intl'
import type { NotificationItem, NotificationKind } from '../notifications.types'
import { MarkAllButton } from './mark-all-button'
import { NotificationRows } from './notification-rows'
import { ReadScope } from './read-scope'

vi.mock('@/i18n/navigation', () => import('@/test/navigation-mock'))
const actions = vi.hoisted(() => ({ markRead: vi.fn(), markAllRead: vi.fn() }))
vi.mock('../actions/mark-read.action', () => ({ markRead: actions.markRead }))
vi.mock('../actions/mark-all-read.action', () => ({ markAllRead: actions.markAllRead }))

const done = { ok: true, data: null }
const failed = { ok: false, error: 'api.errors.UNAVAILABLE' }

function item(over: Partial<NotificationItem> = {}): NotificationItem {
  return {
    id: 'n1',
    kind: 'reply',
    actor: { username: 'maria', avatarUrl: null },
    symbol: null,
    price: null,
    detail: null,
    href: '#comment-1',
    read: false,
    createdAt: '2026-11-30T10:00:00.000Z',
    ...over,
  }
}
const onLeave = vi.fn()
const rows = (...items: NotificationItem[]) => (
  <ReadScope onLeave={onLeave}>
    <MarkAllButton />
    <ul>
      <NotificationRows items={items} />
    </ul>
  </ReadScope>
)

let leave: () => void
beforeEach(() => {
  vi.resetAllMocks()
  leave = subscribeUnread(() => {})
  setUnread(2)
})
afterEach(() => leave())

describe('NotificationRows (NC-05 to NC-07)', () => {
  it.each<[NotificationKind, Partial<NotificationItem>, string]>([
    ['reply', {}, '@maria replied to your comment'],
    ['mention', {}, '@maria mentioned you in a post'],
    ['mentionComment', {}, '@maria mentioned you in a comment'],
    ['mentionThesis', {}, '@maria mentioned you in a thesis'],
    ['thesisUpdate', {}, '@maria posted an update on a thesis you voted on'],
    ['thesisUpdate', { symbol: 'BTC' }, '@maria posted an update on their $BTC thesis'],
    ['thesisCorrect', { actor: null, symbol: 'BTC' }, 'Your $BTC thesis was resolved: Correct'],
    ['thesisIncorrect', { actor: null }, 'Your thesis was resolved: Incorrect'],
    ['thesisDisputed', { actor: null }, 'Your thesis is Disputed'],
    ['thesisCancelled', { actor: null }, 'Your thesis was Cancelled'],
    ['priceAlert', { actor: null, symbol: 'BTC', price: 90000 }, '$BTC reached $90,000'],
  ])('says what happened: %s', (kind, over, text) => {
    renderWithIntl(rows(item({ kind, ...over })))
    expect(screen.getByRole('link')).toHaveTextContent(text)
  })

  it('reads as unread only when it is, and shows the detail when there is one', () => {
    renderWithIntl(rows(item({ detail: 'I agree' }), item({ id: 'n2', read: true })))
    const [unread, read] = screen.getAllByRole('link')
    expect(unread).toHaveAccessibleName(/^Unread: @maria replied to your comment I agree \d/)
    expect(read).toHaveAccessibleName(/^@maria replied/)
  })
})

describe('opening one (NC-12, NC-13)', () => {
  it('leads to its place and marks it at once, once', async () => {
    actions.markRead.mockResolvedValue(done)
    renderWithIntl(rows(item()))
    const link = screen.getByRole('link')
    expect(link).toHaveAttribute('href', '#comment-1')
    await userEvent.click(link)
    await userEvent.click(link)
    expect(actions.markRead).toHaveBeenCalledExactlyOnceWith('n1')
    expect(onLeave).toHaveBeenCalled()
    expect(link).not.toHaveAttribute('data-unread')
    expect(getUnread()).toBe(1)
  })

  it('marks it but keeps the panel with Ctrl-click, which opens another tab', async () => {
    actions.markRead.mockResolvedValue(done)
    onLeave.mockClear()
    renderWithIntl(rows(item()))
    const link = screen.getByRole('link')
    link.addEventListener('click', (event) => event.preventDefault())
    const user = userEvent.setup()
    await user.keyboard('{Control>}')
    await user.click(link)
    await user.keyboard('{/Control}')
    expect(actions.markRead).toHaveBeenCalledExactlyOnceWith('n1')
    expect(onLeave).not.toHaveBeenCalled()
  })

  it.each([
    ['an error', () => Promise.resolve(failed)],
    ['no connection', () => Promise.reject(new Error('offline'))],
  ])('goes back to unread with %s', async (_name, answer) => {
    actions.markRead.mockImplementation(answer)
    renderWithIntl(rows(item()))
    await userEvent.click(screen.getByRole('link'))
    await vi.waitFor(() => expect(screen.getByRole('link')).toHaveAttribute('data-unread'))
    expect(getUnread()).toBe(2)
  })

  it('is not unread again when the router brings back the page it drew before', async () => {
    actions.markRead.mockResolvedValue(done)
    const { unmount } = renderWithIntl(rows(item()))
    await userEvent.click(screen.getByRole('link'))
    unmount()
    renderWithIntl(rows(item()))
    expect(screen.getByRole('link')).not.toHaveAttribute('data-unread')
  })

  it('in a poll, is a button that only marks it, and plain once read (Q5)', async () => {
    actions.markRead.mockResolvedValue(done)
    renderWithIntl(rows(item({ href: null }), item({ id: 'n2', href: null, read: true })))
    expect(screen.queryByRole('link')).toBeNull()
    await userEvent.click(screen.getByRole('button', { name: /replied to your comment/ }))
    expect(actions.markRead).toHaveBeenCalledExactlyOnceWith('n1')
    expect(onLeave).not.toHaveBeenCalled()
  })
})

describe('MarkAllButton (NC-14)', () => {
  const press = () => userEvent.click(screen.getByRole('button', { name: 'Mark all as read' }))

  it('reads every row and the bell at once, and says so', async () => {
    actions.markAllRead.mockResolvedValue(done)
    renderWithIntl(rows(item(), item({ id: 'n2' })))
    await press()
    for (const link of screen.getAllByRole('link')) expect(link).not.toHaveAttribute('data-unread')
    expect(getUnread()).toBe(0)
    expect(screen.getByRole('status')).toHaveTextContent('All notifications marked as read')
    expect(screen.queryByRole('button', { name: 'Mark all as read' })).toBeNull()
    expect(screen.getByRole('status')).toHaveFocus()
  })

  it('goes back and says it when it fails', async () => {
    actions.markAllRead.mockResolvedValue(failed)
    renderWithIntl(rows(item()))
    await press()
    expect(await screen.findByRole('alert')).toHaveTextContent('Could not mark them. Try again.')
    expect(screen.getByRole('button', { name: 'Mark all as read' })).toHaveFocus()
    expect(screen.getByRole('link')).toHaveAttribute('data-unread')
    expect(getUnread()).toBe(2)
  })
})
