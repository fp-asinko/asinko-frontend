import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { renderWithIntl } from '@/test/render-with-intl'
import { conversation, FEDERICO_ID } from '../messages.fixtures'
import { InboxView } from './inbox-view'

const actions = vi.hoisted(() => ({ loadInbox: vi.fn(), loadRequests: vi.fn() }))
vi.mock('../actions/inbox.action', () => actions)

const now = new Date('2026-12-29T12:00:00.000Z')
const page = (items = [conversation()], nextCursor: string | null = null) => ({
  ok: true,
  data: { items, nextCursor },
})

function renderInbox(props: Partial<Parameters<typeof InboxView>[0]> = {}) {
  const handlers = { onOpen: vi.fn(), onRequests: vi.fn() }
  renderWithIntl(<InboxView list="inbox" requests={0} version="0" {...handlers} {...props} />, {
    now,
  })
  return handlers
}

beforeEach(() => vi.resetAllMocks())

describe('InboxView (DM-08 to DM-11)', () => {
  it('lists the conversations and opens one', async () => {
    actions.loadInbox.mockResolvedValue(
      page([
        conversation({ unread: 2 }),
        conversation({
          id: 'c2',
          other: { id: 'u2', username: 'maria', displayName: null, avatarUrl: null },
          lastMessage: { body: 'Thanks', mine: true, at: '2026-12-20T10:00:00.000Z' },
          request: 'sent',
        }),
      ]),
    )
    const { onOpen } = renderInbox()

    const federico = await screen.findByRole('button', { name: /@federico/ })
    expect(federico).toHaveTextContent('It broke the range')
    expect(federico).toHaveTextContent('unread')
    const maria = screen.getByRole('button', { name: /@maria/ })
    expect(maria).toHaveTextContent('You: Thanks')
    expect(maria).toHaveTextContent('Pending')

    await userEvent.click(federico)
    expect(onOpen).toHaveBeenCalledWith(
      expect.objectContaining({ other: expect.objectContaining({ id: FEDERICO_ID }) }),
    )
  })

  it('shows the requests entry with how many wait (DM-10)', async () => {
    actions.loadInbox.mockResolvedValue(page())
    const { onRequests } = renderInbox({ requests: 2 })
    await userEvent.click(await screen.findByRole('button', { name: /Message requests/ }))
    expect(onRequests).toHaveBeenCalled()
  })

  it('says when there is nothing yet', async () => {
    actions.loadInbox.mockResolvedValue(page([]))
    renderInbox()
    expect(await screen.findByText('No messages yet')).toBeInTheDocument()
  })

  it('lists the requests received', async () => {
    actions.loadRequests.mockResolvedValue(page([]))
    renderInbox({ list: 'requests' })
    expect(await screen.findByText('No message requests')).toBeInTheDocument()
    expect(actions.loadInbox).not.toHaveBeenCalled()
  })

  it('offers a retry when it fails, and loads more', async () => {
    actions.loadInbox
      .mockResolvedValueOnce({ ok: false, error: 'api.errors.UNAVAILABLE' })
      .mockResolvedValueOnce(page([conversation()], 'next'))
      .mockResolvedValueOnce(
        page([
          conversation({
            id: 'c3',
            other: { id: 'u3', username: 'jeppe', displayName: null, avatarUrl: null },
          }),
        ]),
      )
    renderInbox()
    await userEvent.click(await screen.findByRole('button', { name: 'Try again' }))
    await userEvent.click(await screen.findByRole('button', { name: 'Load more' }))

    expect(actions.loadInbox).toHaveBeenLastCalledWith('next')
    // The button went away: the focus goes to the first new row (WCAG 2.4.3).
    expect(await screen.findByRole('button', { name: /@jeppe/ })).toHaveFocus()
  })
})

describe('InboxView, new message (specs/message-compose NM-03)', () => {
  it('offers "New message" in an empty inbox', async () => {
    actions.loadInbox.mockResolvedValue(page([]))
    const onCompose = vi.fn()
    renderInbox({ onCompose })
    await userEvent.click(await screen.findByRole('button', { name: 'New message' }))
    expect(onCompose).toHaveBeenCalled()
  })

  it('does not offer it in the empty requests', async () => {
    actions.loadRequests.mockResolvedValue(page([]))
    renderInbox({ list: 'requests', onCompose: vi.fn() })
    await screen.findByText('No message requests')
    expect(screen.queryByRole('button', { name: 'New message' })).not.toBeInTheDocument()
  })
})
