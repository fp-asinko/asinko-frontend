import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { router } from '@/test/navigation-mock'
import { renderWithIntl } from '@/test/render-with-intl'
import type { OnboardingQuestion } from '../onboarding.types'
import { PageQuestionsStep } from './page-questions-step'

vi.mock('@/i18n/navigation', () => import('@/test/navigation-mock'))
const action = vi.hoisted(() => ({ saveOnboardingAnswers: vi.fn() }))
vi.mock('../actions/save-onboarding-answers.action', () => action)

const QUESTIONS: OnboardingQuestion[] = [
  {
    id: '00000000-0000-4000-8000-000000000001',
    text: 'How long have you invested?',
    showIf: null,
    options: [{ id: '00000000-0000-4000-8000-000000000011', text: 'Years' }],
  },
]

const NEXT = '/en/user/ana'

describe('PageQuestionsStep', () => {
  beforeEach(() => vi.clearAllMocks())

  it('goes on to the next step’s address on Skip, keeping where it ends (R3-1)', async () => {
    renderWithIntl(
      <PageQuestionsStep questions={{ ok: true, data: QUESTIONS }} onward="groups" next={NEXT} />,
    )
    await userEvent.click(screen.getByRole('button', { name: 'Skip' }))
    expect(router.push).toHaveBeenCalledWith({
      pathname: '/onboarding',
      query: { step: 'groups', next: NEXT },
    })
    expect(action.saveOnboardingAnswers).not.toHaveBeenCalled()
  })

  it('goes on after the hint, and its title is an h2 under the page’s h1', async () => {
    action.saveOnboardingAnswers.mockResolvedValue({ ok: true, data: null })
    renderWithIntl(
      <PageQuestionsStep questions={{ ok: true, data: QUESTIONS }} onward="people" next={NEXT} />,
    )
    await userEvent.click(screen.getByRole('radio', { name: 'Years' }))
    await userEvent.click(screen.getByRole('button', { name: 'See my hint' }))
    expect(
      await screen.findByRole('heading', { level: 2, name: 'You resemble a great investor' }),
    ).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Continue' }))
    expect(router.push).toHaveBeenCalledWith({
      pathname: '/onboarding',
      query: { step: 'people', next: NEXT },
    })
  })
})
