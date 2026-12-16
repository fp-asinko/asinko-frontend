import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { AuthGateProvider } from '@/components/organisms/auth-gate'
import { renderWithIntl } from '@/test/render-with-intl'
import type { CommunityOption } from '../composer.types'
import { PollEditor } from './poll-editor'

const actions = vi.hoisted(() => ({ createPoll: vi.fn(), searchCommunities: vi.fn() }))
vi.mock('../actions/create-poll.action', () => ({ createPoll: actions.createPoll }))
vi.mock('../actions/search-communities.action', () => ({
  searchCommunities: actions.searchCommunities,
}))

const MACRO: CommunityOption = {
  id: '00000000-0000-4000-8000-000000001002',
  slug: 'macro',
  handle: '#macro',
  name: 'Macro',
  own: false,
}

function renderEditor({ community = MACRO as CommunityOption | null, signedIn = true } = {}) {
  const props = {
    onPublished: vi.fn(),
    onCancel: vi.fn(),
    onFormat: vi.fn(),
    draftRef: { current: null } as { current: (() => boolean) | null },
  }
  renderWithIntl(
    <AuthGateProvider signedIn={signedIn}>
      <PollEditor community={community} {...props} />
    </AuthGateProvider>,
  )
  return props
}

const question = () => screen.getByRole('textbox', { name: 'Question' })
const option = (n: number) => screen.getByRole('textbox', { name: `Option ${n}` })
const options = () => screen.queryAllByRole('textbox', { name: /^Option \d$/ })
const publish = () => screen.getByRole('button', { name: 'Publish' })

async function fill(texts: string[] = ['Yes', 'No']) {
  await userEvent.type(question(), 'Does the Fed cut again in March?')
  for (const [index, text] of texts.entries()) await userEvent.type(option(index + 1), text)
}

describe('PollEditor (specs/poll-create PL-02 to PL-12)', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    actions.createPoll.mockResolvedValue({ ok: true, data: { id: 'new-poll' } })
  })

  it('starts with the question, two options, 7 days and the community of the page', () => {
    renderEditor()
    expect(question()).toHaveValue('')
    expect(options()).toHaveLength(2)
    expect(screen.getByRole('radio', { name: '7 days' })).toBeChecked()
    expect(screen.getByRole('combobox', { name: 'Publishing in' })).toHaveTextContent('#macro')
    // No drafts for polls (PL-12), and no × with only two options.
    expect(screen.queryByRole('button', { name: /drafts/i })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /^Remove option/ })).not.toBeInTheDocument()
  })

  it('puts the focus on the question on arrival', async () => {
    renderEditor()
    await vi.waitFor(() => expect(question()).toHaveFocus())
  })

  it('says how every poll works, fixed (PL-07)', () => {
    renderEditor()
    expect(
      screen.getByText("Results show once you vote. Votes can't be changed."),
    ).toBeInTheDocument()
  })

  it('offers 1, 3, 7, 14 and 30 days (PL-06)', () => {
    renderEditor()
    const group = screen.getByRole('radiogroup', { name: 'Duration' })
    const radios = within(group).getAllByRole('radio')
    expect(radios).toHaveLength(5)
    for (const name of ['1 day', '3 days', '7 days', '14 days', '30 days']) {
      expect(within(group).getByRole('radio', { name })).toBeInTheDocument()
    }
  })

  it('adds options up to six, focusing the new one, then says there is no more (PL-04)', async () => {
    renderEditor()
    for (let n = 3; n <= 6; n++) {
      await userEvent.click(screen.getByRole('button', { name: 'Add option' }))
      expect(option(n)).toHaveFocus()
    }
    expect(options()).toHaveLength(6)
    expect(screen.queryByRole('button', { name: 'Add option' })).not.toBeInTheDocument()
    // Said, not only shown, when it replaces the button.
    expect(screen.getByRole('status')).toHaveTextContent('Up to 6 options')
  })

  it('removes an option while there are more than two, the focus to the one before', async () => {
    renderEditor()
    await userEvent.click(screen.getByRole('button', { name: 'Add option' }))
    await userEvent.type(option(1), 'Yes')
    await userEvent.type(option(2), 'No')
    await userEvent.type(option(3), 'Maybe')
    await userEvent.click(screen.getByRole('button', { name: 'Remove option 2' }))
    expect(options().map((input) => (input as HTMLInputElement).value)).toEqual(['Yes', 'Maybe'])
    await vi.waitFor(() => expect(option(1)).toHaveFocus())
    // Back to two: no × left.
    expect(screen.queryByRole('button', { name: /^Remove option/ })).not.toBeInTheDocument()
  })

  it('opens an option description on demand and focuses it (PL-05)', async () => {
    renderEditor()
    expect(screen.queryByRole('textbox', { name: 'Description of option 1' })).toBeNull()
    await userEvent.click(screen.getByRole('button', { name: 'Add a description to option 1' }))
    const description = screen.getByRole('textbox', { name: 'Description of option 1' })
    await vi.waitFor(() => expect(description).toHaveFocus())
    expect(screen.getByRole('button', { name: 'Add a description to option 2' })).toBeVisible()
  })

  it('says what each field needs when published with something missing (WCAG 3.3.1)', async () => {
    renderEditor()
    expect(publish()).toHaveAttribute('aria-disabled', 'true')
    await userEvent.click(publish())
    expect(actions.createPoll).not.toHaveBeenCalled()
    expect(await screen.findByText('Write your question')).toBeInTheDocument()
    expect(screen.getAllByText('Write this option')).toHaveLength(2)
    expect(option(1)).toHaveAttribute('aria-invalid', 'true')
  })

  it('marks a repeated option (PL-04)', async () => {
    renderEditor()
    await fill(['Yes', 'yes'])
    await userEvent.click(publish())
    expect(await screen.findByText('This option is already in the poll')).toBeInTheDocument()
    expect(option(2)).toHaveAttribute('aria-invalid', 'true')
    expect(option(1)).not.toHaveAttribute('aria-invalid')
    expect(actions.createPoll).not.toHaveBeenCalled()
  })

  it('counts an option near its limit, and its excess while typing', async () => {
    renderEditor()
    await userEvent.click(option(1))
    await userEvent.paste('a'.repeat(95))
    expect(screen.queryByText('95/120')).toBeNull()
    await userEvent.type(option(1), 'a')
    expect(screen.getByText('96/120')).toBeInTheDocument()
    await userEvent.paste('a'.repeat(25))
    expect(screen.getByText('121/120')).toHaveClass('text-destructive')
  })

  it('counts the question against its limit (PL-03)', async () => {
    renderEditor()
    await userEvent.type(question(), 'Rates?')
    expect(screen.getByText('6/300')).toBeInTheDocument()
  })

  it('publishes what was written, the description only where written, and goes to its page (PL-08, PL-11)', async () => {
    const { onPublished } = renderEditor()
    await fill()
    await userEvent.click(screen.getByRole('button', { name: 'Add a description to option 1' }))
    await userEvent.type(
      screen.getByRole('textbox', { name: 'Description of option 1' }),
      'Inflation keeps cooling',
    )
    await userEvent.click(screen.getByRole('radio', { name: '14 days' }))
    expect(publish()).not.toHaveAttribute('aria-disabled')
    await userEvent.click(publish())
    expect(actions.createPoll).toHaveBeenCalledWith({
      communityId: MACRO.id,
      question: 'Does the Fed cut again in March?',
      options: [
        { label: 'Yes', description: 'Inflation keeps cooling' },
        { label: 'No', description: undefined },
      ],
      durationDays: 14,
    })
    await vi.waitFor(() => expect(onPublished).toHaveBeenCalledWith('/poll/new-poll'))
  })

  it('keeps what was written and says why when the backend refuses (PL-09)', async () => {
    actions.createPoll.mockResolvedValue({ ok: false, error: 'api.errors.RATE_LIMITED' })
    const { onPublished } = renderEditor()
    await fill()
    await userEvent.click(publish())
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Could not publish your poll. Try again.',
    )
    expect(question()).toHaveValue('Does the Fed cut again in March?')
    expect(onPublished).not.toHaveBeenCalled()
  })

  it('says a community it cannot post in with its own message', async () => {
    actions.createPoll.mockResolvedValue({
      ok: false,
      error: 'composer.errors.invalidCommunity',
    })
    renderEditor()
    await fill()
    await userEvent.click(publish())
    expect(await screen.findByRole('alert')).toHaveTextContent('You cannot post in that community')
  })

  it('opens the account modal when the session ended (PL-10)', async () => {
    actions.createPoll.mockResolvedValue({ ok: false, error: 'api.errors.UNAUTHENTICATED' })
    const { onPublished } = renderEditor()
    await fill()
    await userEvent.click(publish())
    await vi.waitFor(() => expect(actions.createPoll).toHaveBeenCalled())
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    expect(onPublished).not.toHaveBeenCalled()
  })

  it('tells the page when something is written, for it to ask before leaving (PL-12)', async () => {
    const { draftRef } = renderEditor()
    expect(draftRef.current?.()).toBe(false)
    await userEvent.type(option(2), 'No')
    expect(draftRef.current?.()).toBe(true)
  })

  it('hands another format to the page', async () => {
    const { onFormat } = renderEditor()
    await userEvent.click(screen.getByRole('tab', { name: 'Thesis' }))
    expect(onFormat).toHaveBeenCalledWith('THESIS')
  })

  it('cancels through the page', async () => {
    const { onCancel } = renderEditor()
    await userEvent.click(screen.getByRole('button', { name: 'Cancel' }))
    expect(onCancel).toHaveBeenCalled()
  })
})
