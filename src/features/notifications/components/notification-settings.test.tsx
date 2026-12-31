import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { renderWithIntl } from '@/test/render-with-intl'
import { NotificationSettings } from './notification-settings'

const deps = vi.hoisted(() => ({
  loadPreferences: vi.fn(),
  setPreference: vi.fn(),
  notify: vi.fn(),
}))
vi.mock('../actions/load-preferences.action', () => ({ loadPreferences: deps.loadPreferences }))
vi.mock('../actions/set-preference.action', () => ({ setPreference: deps.setPreference }))
vi.mock('@/components/organisms/toaster/notify', () => ({ notify: deps.notify }))

const ON = {
  reply: true,
  mention: true,
  thesisResolved: true,
  priceAlert: true,
  newFollower: true,
  milestone: true,
}
const FAILED = { ok: false, error: 'api.errors.UNAVAILABLE' }
const mentions = () => screen.getByRole('switch', { name: 'Mentions' })

beforeEach(() => {
  vi.resetAllMocks()
  deps.loadPreferences.mockResolvedValue({ ok: true, data: { ...ON, priceAlert: false } })
})

describe('NotificationSettings (specs/notification-settings)', () => {
  it('shows each type in its group, with what it tells and whether it is on (NS-02 to NS-04)', async () => {
    renderWithIntl(<NotificationSettings />)
    const activity = await screen.findByRole('region', { name: 'Activity' })
    expect(within(activity).getAllByRole('switch')).toHaveLength(4)
    expect(within(activity).getByRole('switch', { name: 'New followers' })).toBeChecked()
    expect(
      within(activity).getByRole('switch', { name: 'Milestones' }),
    ).toHaveAccessibleDescription('When your posts, polls or comments reach a number of votes.')
    // specs/backend-answer-1215 BA-06: the theses keep only their resolution. And without
    // `thesisVote` in the GET (ON has none), its switch is not there (backend-answer-1217 TV-06).
    const theses = screen.getByRole('region', { name: 'Theses' })
    expect(within(theses).getAllByRole('switch')).toHaveLength(1)
    expect(within(theses).getByRole('switch', { name: 'Your theses’ results' })).toBeChecked()
    expect(screen.queryByRole('switch', { name: 'Votes on your theses' })).not.toBeInTheDocument()
    expect(mentions()).toHaveAccessibleDescription(
      'When someone mentions you in a post, a thesis or a comment.',
    )
    expect(mentions()).toBeChecked()
    expect(screen.getByRole('switch', { name: 'Price alerts' })).not.toBeChecked()
  })

  it.each([
    ['es', 'Hitos', 'Cuando tus posts, encuestas o comentarios llegan a un número de votos.'],
    ['pt', 'Conquistas', 'Quando seus posts, enquetes ou comentários chegam a um número de votos.'],
  ] as const)(
    'says the milestones are for posts, polls and comments in %s (backend-answer-1217 TV-07)',
    async (locale, name, description) => {
      renderWithIntl(<NotificationSettings />, { locale })
      expect(await screen.findByRole('switch', { name })).toHaveAccessibleDescription(description)
    },
  )

  it('says it when it cannot load them, and tries again (NS-06)', async () => {
    deps.loadPreferences.mockResolvedValueOnce(FAILED)
    renderWithIntl(<NotificationSettings />)
    await userEvent.click(await screen.findByRole('button', { name: 'Try again' }))
    expect(await screen.findByRole('switch', { name: 'Replies' })).toBeInTheDocument()
    expect(deps.loadPreferences).toHaveBeenCalledTimes(2)
  })

  it('saves a switch when touched, at once, and says so (NS-07, NS-09)', async () => {
    let answer!: (value: unknown) => void
    deps.setPreference.mockReturnValue(new Promise((resolve) => (answer = resolve)))
    renderWithIntl(<NotificationSettings />)
    await userEvent.click(await screen.findByText('Mentions'))
    expect(deps.setPreference).toHaveBeenCalledExactlyOnceWith({ type: 'mention', inApp: false })
    expect(mentions()).not.toBeChecked()
    expect(mentions()).toHaveAttribute('aria-disabled', 'true')
    answer({ ok: true, data: { ...ON, mention: false } })
    await vi.waitFor(() => expect(mentions()).not.toHaveAttribute('aria-disabled', 'true'))
    expect(mentions()).not.toBeChecked()
    expect(deps.notify).toHaveBeenCalledWith({ message: 'Preferences saved', kind: 'success' })
  })

  it.each([
    ['an error', () => Promise.resolve(FAILED)],
    ['no connection', () => Promise.reject(new Error('offline'))],
    // A type the backend no longer takes (422, specs/backend-answer-1215 BA-10).
    [
      'a type it no longer takes',
      () => Promise.resolve({ ok: false, error: 'api.errors.INVALID' }),
    ],
  ])('goes back and says it with %s (NS-08)', async (_name, answer) => {
    deps.setPreference.mockImplementation(answer)
    renderWithIntl(<NotificationSettings />)
    await userEvent.click(await screen.findByRole('switch', { name: 'Price alerts' }))
    await vi.waitFor(() =>
      expect(deps.notify).toHaveBeenCalledWith({
        message: 'Could not save. Try again.',
        kind: 'error',
      }),
    )
    expect(screen.getByRole('switch', { name: 'Price alerts' })).not.toBeChecked()
  })

  it('shows only the types the backend sends, without an empty group (backend-answer-1215 BA-09)', async () => {
    const { thesisResolved: _resolved, priceAlert: _alert, ...activity } = ON
    deps.loadPreferences.mockResolvedValue({ ok: true, data: { ...activity, mention: false } })
    renderWithIntl(<NotificationSettings />)
    expect(await screen.findByRole('region', { name: 'Activity' })).toBeInTheDocument()
    expect(screen.getAllByRole('switch')).toHaveLength(4)
    expect(screen.queryByRole('region', { name: 'Theses' })).toBeNull()
    expect(screen.queryByRole('region', { name: 'Market' })).toBeNull()
    expect(mentions()).not.toBeChecked()
  })

  it('shows the votes on your theses after their result, and saves them (backend-answer-1217 TV-05)', async () => {
    deps.loadPreferences.mockResolvedValue({ ok: true, data: { ...ON, thesisVote: true } })
    deps.setPreference.mockResolvedValue({ ok: true, data: { ...ON, thesisVote: false } })
    renderWithIntl(<NotificationSettings />)
    const theses = await screen.findByRole('region', { name: 'Theses' })
    const [result, votes] = within(theses).getAllByRole('switch')
    expect(result).toHaveAccessibleName('Your theses’ results')
    expect(votes).toHaveAccessibleName('Votes on your theses')
    expect(votes).toHaveAccessibleDescription('When a thesis of yours reaches a number of votes.')
    expect(votes).toBeChecked()
    await userEvent.click(votes!)
    expect(deps.setPreference).toHaveBeenCalledExactlyOnceWith({ type: 'thesisVote', inApp: false })
    await vi.waitFor(() => expect(votes).not.toBeChecked())
  })

  it('shows the groups handed to you among the activity, and saves them (backend-answer-1230 BR-08)', async () => {
    deps.loadPreferences.mockResolvedValue({ ok: true, data: { ...ON, groupOwnership: true } })
    deps.setPreference.mockResolvedValue({ ok: true, data: { ...ON, groupOwnership: false } })
    renderWithIntl(<NotificationSettings />)
    const activity = await screen.findByRole('region', { name: 'Activity' })
    const handed = within(activity).getByRole('switch', { name: 'Groups handed to you' })
    expect(handed).toHaveAccessibleDescription(
      'When a group passes to you because the person who ran it deleted their account.',
    )
    expect(handed).toBeChecked()
    await userEvent.click(handed)
    expect(deps.setPreference).toHaveBeenCalledExactlyOnceWith({
      type: 'groupOwnership',
      inApp: false,
    })
    await vi.waitFor(() => expect(handed).not.toBeChecked())
  })

  it('works from the keyboard', async () => {
    deps.setPreference.mockResolvedValue({ ok: true, data: { ...ON, reply: false } })
    renderWithIntl(<NotificationSettings />)
    await screen.findByRole('switch', { name: 'Replies' })
    await userEvent.tab()
    expect(screen.getByRole('switch', { name: 'Replies' })).toHaveFocus()
    await userEvent.keyboard(' ')
    expect(deps.setPreference).toHaveBeenCalledWith({ type: 'reply', inApp: false })
  })
})
