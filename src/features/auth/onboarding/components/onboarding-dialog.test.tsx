import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { ReactNode } from 'react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { Dialog, DialogContent } from '@/components/ui/dialog'
import { renderWithIntl } from '@/test/render-with-intl'
import type { GroupSuggestion, PersonSuggestion } from '../onboarding.types'
import { OnboardingDialog } from './onboarding-dialog'

const { load, finish, setCloseHandler } = vi.hoisted(() => ({
  load: vi.fn(),
  finish: vi.fn(),
  setCloseHandler: vi.fn(),
}))
vi.mock('../actions/load-onboarding-step.action', () => ({ loadOnboardingStep: load }))
vi.mock('../actions/finish-onboarding.action', () => ({ finishOnboarding: finish }))
vi.mock('@/lib/communities/join-community.action', () => ({ joinCommunity: vi.fn() }))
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

function answer({ step }: { step: string }) {
  if (step === 'interests') {
    return Promise.resolve({
      ok: true,
      data: {
        step,
        topics: [
          { slug: 'crypto', name: 'Crypto' },
          { slug: 'macro', name: 'Macro' },
        ],
      },
    })
  }
  if (step === 'groups') return Promise.resolve({ ok: true, data: { step, groups: [MACRO] } })
  return Promise.resolve({ ok: true, data: { step, people: [MARIA] } })
}

const inDialog = (ui: ReactNode) =>
  renderWithIntl(
    <Dialog open>
      <DialogContent showCloseButton={false}>{ui}</DialogContent>
    </Dialog>,
  )

describe('OnboardingDialog', () => {
  beforeEach(() => {
    load.mockReset().mockImplementation(answer)
    finish.mockReset().mockResolvedValue({ ok: true, data: null })
    setCloseHandler.mockReset()
  })

  it('goes through the three steps with the picked topics', async () => {
    const user = userEvent.setup()
    inDialog(<OnboardingDialog start="interests" onDone={vi.fn()} />)

    expect(screen.getByRole('heading', { name: 'What are you into?' })).toHaveFocus()
    await user.click(await screen.findByRole('checkbox', { name: 'Crypto' }))
    await user.click(screen.getByRole('button', { name: 'Continue' }))

    expect(await screen.findByText('#macro')).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Groups for you' })).toHaveFocus()
    expect(screen.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '2')
    expect(load).toHaveBeenLastCalledWith({ step: 'groups', topics: ['crypto'] })

    await user.click(screen.getByRole('button', { name: 'Continue' }))
    expect(await screen.findByText('María Pérez')).toBeInTheDocument()
    expect(load).toHaveBeenLastCalledWith({ step: 'people', topics: ['crypto'] })
  })

  it('asks for a topic before Continue, and Skip goes on without any', async () => {
    const user = userEvent.setup()
    inDialog(<OnboardingDialog start="interests" onDone={vi.fn()} />)

    await screen.findByRole('checkbox', { name: 'Crypto' })
    await user.click(screen.getByRole('button', { name: 'Continue' }))
    expect(screen.getByText('Pick at least one topic to continue, or skip.')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Skip' }))
    await screen.findByText('#macro')
    expect(load).toHaveBeenLastCalledWith({ step: 'groups', topics: [] })
  })

  it('goes back keeping the picks, without loading the topics again', async () => {
    const user = userEvent.setup()
    inDialog(<OnboardingDialog start="interests" onDone={vi.fn()} />)

    await user.click(await screen.findByRole('checkbox', { name: 'Crypto' }))
    await user.click(screen.getByRole('button', { name: 'Continue' }))
    await screen.findByText('#macro')
    await user.click(screen.getByRole('button', { name: 'Back' }))

    expect(screen.getByRole('checkbox', { name: 'Crypto' })).toBeChecked()
    expect(load.mock.calls.filter(([raw]) => raw.step === 'interests')).toHaveLength(1)
  })

  it('opens on the people from the profile, and Finish ends it once', async () => {
    const user = userEvent.setup()
    const onDone = vi.fn()
    inDialog(<OnboardingDialog start="people" onDone={onDone} />)

    const row = await screen.findByRole('listitem')
    expect(within(row).getByText('María Pérez')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Finish' }))
    await user.click(screen.getByRole('button', { name: 'Skip' }))

    await waitFor(() => expect(onDone).toHaveBeenCalledOnce())
    expect(finish).toHaveBeenCalledOnce()
  })

  it('makes closing the modal end it, even if the mark fails', async () => {
    finish.mockRejectedValue(new Error('down'))
    const onDone = vi.fn()
    inDialog(<OnboardingDialog start="interests" onDone={onDone} />)

    const handler = setCloseHandler.mock.calls.findLast(([value]) => value)?.[0]
    handler()
    await waitFor(() => expect(onDone).toHaveBeenCalledOnce())
  })

  it('shows the empty states when a step fails', async () => {
    load.mockResolvedValue({ ok: false, error: 'api.errors.UNAVAILABLE' })
    const user = userEvent.setup()
    inDialog(<OnboardingDialog start="interests" onDone={vi.fn()} />)

    await user.click(await screen.findByRole('button', { name: 'Continue' }))
    // Shown, and said by the live region that is always there.
    expect(await screen.findAllByText(/couldn’t load the groups/)).toHaveLength(2)
    expect(screen.getAllByText(/couldn’t load the groups/)[0]).toHaveAttribute(
      'aria-live',
      'polite',
    )
  })
})
