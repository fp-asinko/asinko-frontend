import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { ReactNode } from 'react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { JoinedProvider } from '@/components/organisms/join'
import { Dialog, DialogContent } from '@/components/ui/dialog'
import { renderWithIntl } from '@/test/render-with-intl'
import type { GroupSuggestion, Identity, PersonSuggestion } from '../onboarding.types'
import { OnboardingDialog } from './onboarding-dialog'

const { load, finish, setCloseHandler } = vi.hoisted(() => ({
  load: vi.fn(),
  finish: vi.fn(),
  setCloseHandler: vi.fn(),
}))
vi.mock('../actions/load-onboarding-step.action', () => ({ loadOnboardingStep: load }))
vi.mock('../actions/finish-onboarding.action', () => ({ finishOnboarding: finish }))
vi.mock('../actions/save-onboarding-answers.action', () => ({
  saveOnboardingAnswers: vi.fn().mockResolvedValue({ ok: true, data: null }),
}))
vi.mock('@/lib/communities/join-community.action', () => ({
  joinCommunity: vi.fn().mockResolvedValue({ ok: true, data: null }),
}))
vi.mock('@/lib/communities/leave-community.action', () => ({ leaveCommunity: vi.fn() }))
vi.mock('@/components/organisms/auth-gate', () => ({
  useGateDialog: () => ({ setCloseHandler }),
  useAuthGate: () => ({ openGate: vi.fn(), requireAccount: () => true }),
}))

const MACRO: GroupSuggestion = {
  handle: '#macro',
  slug: 'macro',
  path: '/hub/macro',
  name: 'Macro',
  description: null,
  memberCount: 1200,
  avatarUrl: null,
  colorKey: 'macro',
  match: false,
  topics: [],
  topPost: null,
}
const MARIA: PersonSuggestion = {
  id: '6f1c1c43-7a2b-4d36-9a3c-0a0b6f2a1b11',
  username: 'maria',
  handle: '@maria',
  path: '/user/maria',
  displayName: 'María Pérez',
  headline: null,
  avatarUrl: null,
  accuracyRate: 0.72,
  channelSlug: 'maria',
  identity: 'REAL',
  verified: false,
  resolvedTheses: 0,
  communities: [],
  latestPost: null,
}

const QUESTION = {
  id: '00000000-0000-4000-8000-000000000001',
  text: 'How long have you invested?',
  showIf: null,
  options: [{ id: '00000000-0000-4000-8000-000000000011', text: 'Years' }],
}

const answerAs =
  (identity: Identity) =>
  ({ step }: { step: string }) => {
    if (step === 'questions') {
      return Promise.resolve({ ok: true, data: { step, questions: [QUESTION], identity } })
    }
    if (step === 'groups') {
      return Promise.resolve({ ok: true, data: { step, groups: [MACRO], identity } })
    }
    return Promise.resolve({ ok: true, data: { step, people: [MARIA], identity } })
  }

const inDialog = (ui: ReactNode) =>
  renderWithIntl(
    <JoinedProvider>
      <Dialog open>
        <DialogContent showCloseButton={false}>{ui}</DialogContent>
      </Dialog>
    </JoinedProvider>,
  )

const progress = () => screen.getByRole('progressbar').getAttribute('aria-valuetext')

describe('OnboardingDialog (specs/onboarding R3-1)', () => {
  beforeEach(() => {
    load.mockReset().mockImplementation(answerAs('ALIAS'))
    finish.mockReset().mockResolvedValue({ ok: true, data: null })
    setCloseHandler.mockReset()
  })

  it('with an alias, goes questions, groups, people, in a bar of four (OB3-09)', async () => {
    const user = userEvent.setup()
    const onDone = vi.fn()
    inDialog(<OnboardingDialog start="questions" onDone={onDone} />)

    expect(screen.getByRole('heading', { name: 'Tell us about you' })).toHaveFocus()
    await screen.findByRole('radiogroup', { name: 'How long have you invested?' })
    expect(progress()).toBe('Step 2 of 4')
    await user.click(screen.getByRole('button', { name: 'Skip' }))

    expect(await screen.findByRole('button', { name: 'Join #macro' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Join your groups' })).toHaveFocus()
    expect(progress()).toBe('Step 3 of 4')
    await user.click(screen.getByRole('button', { name: 'Join #macro' }))
    await user.click(screen.getByRole('button', { name: 'Continue' }))

    expect(await screen.findByRole('button', { name: 'Follow @maria' })).toBeInTheDocument()
    expect(progress()).toBe('Step 4 of 4')
    await user.click(screen.getByRole('button', { name: 'Skip for now' }))
    await waitFor(() => expect(onDone).toHaveBeenCalledOnce())
    expect(finish).toHaveBeenCalledOnce()
  })

  it('with your name, puts people before groups, and goes back without loading again', async () => {
    load.mockImplementation(answerAs('REAL'))
    const user = userEvent.setup()
    inDialog(<OnboardingDialog start="questions" onDone={vi.fn()} />)

    await user.click(await screen.findByRole('radio', { name: 'Years' }))
    await user.click(screen.getByRole('button', { name: 'See my hint' }))
    await user.click(await screen.findByRole('button', { name: 'Continue' }))

    expect(await screen.findByRole('button', { name: 'Follow @maria' })).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Skip for now' }))
    expect(await screen.findByRole('button', { name: 'Join #macro' })).toBeInTheDocument()
    expect(progress()).toBe('Step 4 of 4')

    await user.click(screen.getByRole('button', { name: 'Back' }))
    expect(screen.getByRole('button', { name: 'Follow @maria' })).toBeInTheDocument()
    expect(load.mock.calls.filter(([raw]) => raw.step === 'people')).toHaveLength(1)
  })

  it('opens on the groups from the profile, with the panel, and ends where they are last', async () => {
    load.mockImplementation(answerAs('REAL'))
    const user = userEvent.setup()
    const onDone = vi.fn()
    inDialog(<OnboardingDialog start="groups" onDone={onDone} />)

    await user.click(await screen.findByRole('button', { name: 'Join #macro' }))
    expect(screen.getByRole('complementary', { name: 'Your preview' })).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Finish' }))
    await waitFor(() => expect(onDone).toHaveBeenCalledOnce())
  })

  it('makes closing the modal end it, even if the mark fails', async () => {
    finish.mockRejectedValue(new Error('down'))
    const onDone = vi.fn()
    inDialog(<OnboardingDialog start="questions" onDone={onDone} />)

    const handler = setCloseHandler.mock.calls.findLast(([value]) => value)?.[0]
    handler()
    await waitFor(() => expect(onDone).toHaveBeenCalledOnce())
  })

  it('goes on when a step fails, and says so', async () => {
    load.mockResolvedValue({ ok: false, error: 'api.errors.UNAVAILABLE' })
    const user = userEvent.setup()
    inDialog(<OnboardingDialog start="questions" onDone={vi.fn()} />)

    await user.click(await screen.findByRole('button', { name: 'Continue' }))
    // Shown, and said by the live region that is always there.
    expect(await screen.findAllByText(/couldn’t load the/)).toHaveLength(2)
    expect(screen.getAllByText(/couldn’t load the/)[0]).toHaveAttribute('aria-live', 'polite')
  })
})
