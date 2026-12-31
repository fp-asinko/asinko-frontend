import { act, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { startMessagesPolling } from '@/lib/messages/messages-store'
import { renderWithIntl } from '@/test/render-with-intl'
import { ComposeView } from './compose-view'

const actions = vi.hoisted(() => ({ loadFollowing: vi.fn() }))
vi.mock('../actions/following.action', () => actions)

const person = (n: number, username: string, displayName: string | null = null) => ({
  userId: `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`,
  username,
  displayName,
  avatarUrl: null,
})
const MARIA = person(1, 'maria', 'María Ruiz')
const JEPPE = person(2, 'jeppe', 'Jeppe Kirk')
const answer = (items: unknown[], nextCursor: string | null = null, more = false) => ({
  ok: true,
  data: { items, nextCursor, more },
})

function renderCompose() {
  const onPick = vi.fn()
  renderWithIntl(
    <ComposeView back={null} close={<button type="button">Close</button>} onPick={onPick} />,
  )
  return { onPick }
}

let stop: () => void
beforeEach(() => {
  vi.resetAllMocks()
  stop = startMessagesPolling()
})
afterEach(() => stop())

describe('ComposeView (specs/message-compose)', () => {
  it('shows skeleton rows while the first page loads (NM-11)', () => {
    actions.loadFollowing.mockReturnValue(new Promise(() => {}))
    renderCompose()
    expect(screen.getByText('Loading people you follow')).toBeInTheDocument()
  })

  it('lists the people you follow, with the search focused, and picks one (NM-04, NM-05, NM-10)', async () => {
    actions.loadFollowing.mockResolvedValue(answer([MARIA, JEPPE]))
    const { onPick } = renderCompose()
    expect(screen.getByRole('heading', { name: 'New message' })).toBeInTheDocument()
    expect(screen.getByRole('searchbox', { name: 'Search people you follow' })).toHaveFocus()
    await userEvent.click(await screen.findByRole('button', { name: 'María Ruiz, @maria' }))
    expect(onPick).toHaveBeenCalledWith(MARIA)
    expect(actions.loadFollowing).toHaveBeenCalledWith({ q: '' })
  })

  it('searches what was typed after a pause, without the @ (NM-07)', async () => {
    actions.loadFollowing.mockImplementation(async ({ q }: { q: string }) =>
      answer(q ? [MARIA] : [MARIA, JEPPE]),
    )
    renderCompose()
    await screen.findByRole('button', { name: /@jeppe/ })
    await userEvent.type(screen.getByRole('searchbox'), '@mar')
    await waitFor(() => expect(actions.loadFollowing).toHaveBeenLastCalledWith({ q: 'mar' }))
    await waitFor(() => expect(screen.queryByRole('button', { name: /@jeppe/ })).toBeNull())
    // One request for the whole word, not one per letter.
    expect(actions.loadFollowing).toHaveBeenCalledTimes(2)
  })

  it('never lets an old answer cover a new one (NM-07)', async () => {
    let resolveOld: (value: unknown) => void = () => {}
    actions.loadFollowing
      .mockResolvedValueOnce(answer([MARIA, JEPPE]))
      .mockReturnValueOnce(new Promise((resolve) => (resolveOld = resolve)))
      .mockResolvedValueOnce(answer([JEPPE]))
    renderCompose()
    await screen.findByRole('button', { name: /@maria/ })
    const search = screen.getByRole('searchbox')
    await userEvent.type(search, 'm')
    await waitFor(() => expect(actions.loadFollowing).toHaveBeenCalledTimes(2))
    await userEvent.clear(search)
    await userEvent.type(search, 'j')
    await waitFor(() => expect(actions.loadFollowing).toHaveBeenCalledTimes(3))
    await waitFor(() => expect(screen.queryByRole('button', { name: /@maria/ })).toBeNull())
    await act(async () => resolveOld(answer([MARIA])))
    expect(screen.queryByRole('button', { name: /@maria/ })).toBeNull()
    expect(screen.getByRole('button', { name: /@jeppe/ })).toBeInTheDocument()
  })

  it('says nobody matches, and tells the reader once (NM-13)', async () => {
    actions.loadFollowing.mockImplementation(async ({ q }: { q: string }) =>
      answer(q ? [] : [MARIA]),
    )
    renderCompose()
    await screen.findByRole('button', { name: /@maria/ })
    await userEvent.type(screen.getByRole('searchbox'), 'zz')
    expect(await screen.findByText('No one you follow matches “zz”')).toBeInTheDocument()
    expect(screen.getByRole('status')).toHaveTextContent('No one you follow matches “zz”')
  })

  it('without anyone followed, explains why and shows no search (NM-12)', async () => {
    actions.loadFollowing.mockResolvedValue(answer([]))
    renderCompose()
    expect(await screen.findByText("You don't follow anyone yet")).toBeInTheDocument()
    expect(screen.getByText('You can only write to people you follow.')).toBeInTheDocument()
    expect(screen.queryByRole('searchbox')).toBeNull()
  })

  it('shows the error with Try again, which asks again (NM-14)', async () => {
    actions.loadFollowing
      .mockResolvedValueOnce({ ok: false, error: 'api.errors.UNAVAILABLE' })
      .mockResolvedValueOnce(answer([MARIA]))
    renderCompose()
    expect(await screen.findByText("We couldn't load the people you follow")).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Try again' }))
    expect(await screen.findByRole('button', { name: /@maria/ })).toBeInTheDocument()
  })

  it('loads more, focusing the first new row (NM-05)', async () => {
    actions.loadFollowing
      .mockResolvedValueOnce(answer([MARIA], 'c2'))
      .mockResolvedValueOnce(answer([JEPPE]))
    renderCompose()
    await userEvent.click(await screen.findByRole('button', { name: 'Load more' }))
    expect(actions.loadFollowing).toHaveBeenLastCalledWith({ cursor: 'c2' })
    await waitFor(() => expect(screen.getByRole('button', { name: /@jeppe/ })).toHaveFocus())
    expect(screen.queryByRole('button', { name: 'Load more' })).toBeNull()
  })

  it('says there may be more past the 200 searched (NM-08)', async () => {
    actions.loadFollowing.mockImplementation(async ({ q }: { q: string }) =>
      q ? answer([MARIA], null, true) : answer([MARIA, JEPPE]),
    )
    renderCompose()
    await screen.findByRole('button', { name: /@jeppe/ })
    await userEvent.type(screen.getByRole('searchbox'), 'mar')
    expect(
      await screen.findByText('There may be more: look for them on their profile.'),
    ).toBeInTheDocument()
  })

  it('shows the error when the action itself fails, not a skeleton forever (NM-14)', async () => {
    actions.loadFollowing.mockRejectedValue(new Error('connection dropped'))
    renderCompose()
    expect(await screen.findByText("We couldn't load the people you follow")).toBeInTheDocument()
  })

  it('says loading more failed in place, keeping the list (NM-14)', async () => {
    actions.loadFollowing
      .mockResolvedValueOnce(answer([MARIA], 'c2'))
      .mockRejectedValueOnce(new Error('connection dropped'))
    renderCompose()
    await userEvent.click(await screen.findByRole('button', { name: 'Load more' }))
    expect(await screen.findByText("We couldn't load more. Try again.")).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /@maria/ })).toBeInTheDocument()
  })
})
