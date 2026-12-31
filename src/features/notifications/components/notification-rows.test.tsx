import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { getUnread, setUnread, subscribeUnread } from '@/lib/notifications/unread-store'
import { renderWithIntl } from '@/test/render-with-intl'
import type { NotificationItem, NotificationKind } from '../notifications.types'
import { MarkAllButton } from './mark-all-button'
import { groupOf, NotificationRows } from './notification-rows'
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
    others: [],
    count: 1,
    symbol: null,
    price: null,
    milestone: null,
    communityName: null,
    detail: null,
    href: '#comment-1',
    read: false,
    at: '2026-11-30T10:00:00.000Z',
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
    ['thesisCorrect', { actor: null, symbol: 'BTC' }, 'Your $BTC thesis was resolved: Correct'],
    ['thesisIncorrect', { actor: null }, 'Your thesis was resolved: Incorrect'],
    ['thesisDisputed', { actor: null }, 'Your thesis is Disputed'],
    ['thesisCancelled', { actor: null }, 'Your thesis was Cancelled'],
    ['priceAlert', { actor: null, symbol: 'BTC', price: 90000 }, '$BTC reached $90,000'],
    // specs/backend-answer-1210: the new types (BN-08 to BN-10) and the grouped ones (BN-06).
    ['reply', { count: 5 }, '5 replies to your comment, the latest from @maria'],
    ['newFollower', {}, '@maria started following you'],
    ['newFollower', { others: ['juan'], count: 2 }, '@maria and @juan started following you'],
    [
      'newFollower',
      { others: ['juan', 'ana'], count: 5 },
      '@maria, @juan and 3 others started following you',
    ],
    ['newFollower', { count: 2 }, '@maria and 1 other started following you'],
    // One of them deleted their account: two names and the rest.
    [
      'newFollower',
      { others: ['juan'], count: 3 },
      '@maria, @juan and 1 other started following you',
    ],
    [
      'milestone',
      { actor: null, milestone: { threshold: 10, metric: 'upvotes', on: 'post' } },
      'Your post reached 10 upvotes',
    ],
    [
      'milestone',
      { actor: null, milestone: { threshold: 1, metric: 'upvotes', on: 'comment' } },
      'Your comment reached 1 upvote',
    ],
    [
      'milestone',
      { actor: null, milestone: { threshold: 1000, metric: 'pollVotes', on: 'poll' } },
      'Your poll reached 1,000 votes',
    ],
    // specs/backend-answer-1217 TV-02: votes on a thesis, with its asset or without one.
    [
      'thesisVote',
      { actor: null, symbol: 'BTC', milestone: { threshold: 5, metric: 'votes', on: 'thesis' } },
      'Your $BTC thesis reached 5 votes',
    ],
    [
      'thesisVote',
      { actor: null, milestone: { threshold: 1, metric: 'votes', on: 'thesis' } },
      'Your thesis reached 1 vote',
    ],
    // specs/backend-answer-1230: a deleted account (BR-04) and a group that passed to you (BR-07).
    ['reply', { actor: { deleted: true } }, 'Deleted account replied to your comment'],
    [
      'groupOwnership',
      { actor: null, communityName: 'Group One' },
      'You now run Group One. The person who ran it deleted their account.',
    ],
  ])('says what happened: %s', (kind, over, text) => {
    renderWithIntl(rows(item({ kind, ...over })))
    expect(screen.getByRole('link')).toHaveTextContent(text)
  })
  it('shows no photo for a deleted account (specs/backend-answer-1230 BR-04)', () => {
    const { container } = renderWithIntl(rows(item({ actor: { deleted: true } })))
    expect(container.querySelector('img')).toBeNull()
    expect(screen.getByRole('link')).not.toHaveTextContent('@')
  })

  // The Spanish and Portuguese branches agree the verb and the possessive on their own.
  it.each<['es' | 'pt', NotificationKind, Partial<NotificationItem>, string]>([
    ['es', 'reply', { count: 5 }, '5 respuestas a tu comentario, la última de @maria'],
    ['es', 'newFollower', {}, '@maria empezó a seguirte'],
    ['es', 'newFollower', { others: ['juan'], count: 2 }, '@maria y @juan empezaron a seguirte'],
    [
      'es',
      'newFollower',
      { others: ['juan', 'ana'], count: 5 },
      '@maria, @juan y 3 personas más empezaron a seguirte',
    ],
    ['es', 'newFollower', { count: 2 }, '@maria y 1 persona más empezaron a seguirte'],
    [
      'es',
      'milestone',
      { actor: null, milestone: { threshold: 1000, metric: 'pollVotes', on: 'poll' } },
      'Tu encuesta llegó a 1000 votos',
    ],
    ['pt', 'reply', { count: 5 }, '5 respostas ao seu comentário, a última de @maria'],
    ['pt', 'newFollower', {}, '@maria começou a seguir você'],
    ['pt', 'newFollower', { others: ['juan'], count: 2 }, '@maria e @juan começaram a seguir você'],
    [
      'pt',
      'newFollower',
      { others: ['juan', 'ana'], count: 5 },
      '@maria, @juan e mais 3 pessoas começaram a seguir você',
    ],
    ['pt', 'newFollower', { count: 2 }, '@maria e mais 1 pessoa começaram a seguir você'],
    [
      'pt',
      'milestone',
      { actor: null, milestone: { threshold: 10, metric: 'upvotes', on: 'thesis' } },
      'Sua tese chegou a 10 votos positivos',
    ],
    [
      'pt',
      'milestone',
      { actor: null, milestone: { threshold: 1, metric: 'upvotes', on: 'post' } },
      'Seu post chegou a 1 voto positivo',
    ],
    [
      'es',
      'thesisVote',
      { actor: null, symbol: 'BTC', milestone: { threshold: 5, metric: 'votes', on: 'thesis' } },
      'Tu tesis de $BTC llegó a 5 votos',
    ],
    [
      'es',
      'thesisVote',
      { actor: null, milestone: { threshold: 1, metric: 'votes', on: 'thesis' } },
      'Tu tesis llegó a 1 voto',
    ],
    [
      'pt',
      'thesisVote',
      { actor: null, symbol: 'BTC', milestone: { threshold: 25, metric: 'votes', on: 'thesis' } },
      'Sua tese de $BTC chegou a 25 votos',
    ],
  ])('says it in %s: %s', (locale, kind, over, text) => {
    renderWithIntl(rows(item({ kind, ...over })), { locale })
    expect(screen.getByRole('link')).toHaveTextContent(text)
  })

  it('reads as unread only when it is, and shows the detail when there is one', () => {
    renderWithIntl(rows(item({ detail: 'I agree' }), item({ id: 'n2', read: true })))
    const [unread, read] = screen.getAllByRole('link')
    expect(unread).toHaveAccessibleName(/^Unread: @maria replied to your comment I agree \d/)
    expect(read).toHaveAccessibleName(/^@maria replied/)
  })
})

describe('groupOf (BN-06)', () => {
  it('names one, two, two and the rest, or one and the rest', () => {
    expect(groupOf({ count: 1, others: [] })).toEqual({ group: 'one', rest: 0 })
    expect(groupOf({ count: 2, others: ['juan'] })).toEqual({ group: 'two', rest: 0 })
    expect(groupOf({ count: 5, others: ['juan', 'ana'] })).toEqual({ group: 'many', rest: 3 })
    expect(groupOf({ count: 4, others: [] })).toEqual({ group: 'some', rest: 3 })
    // A deleted account leaves fewer names than people.
    expect(groupOf({ count: 3, others: ['juan'] })).toEqual({ group: 'many', rest: 1 })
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
