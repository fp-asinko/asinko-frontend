import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { renderWithIntl } from '@/test/render-with-intl'
import type { OnboardingQuestion } from '../onboarding.types'
import { QuestionsStep } from './questions-step'

const action = vi.hoisted(() => ({ saveOnboardingAnswers: vi.fn() }))
vi.mock('../actions/save-onboarding-answers.action', () => action)

const id = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`

const QUESTIONS: OnboardingQuestion[] = [
  {
    id: id(1),
    text: 'How long have you invested?',
    showIf: null,
    options: [
      { id: id(11), text: 'Just starting' },
      { id: id(12), text: 'Years' },
    ],
  },
  {
    id: id(2),
    text: 'What are you after?',
    showIf: { questionId: id(1), optionIds: [id(11)] },
    options: [
      { id: id(21), text: 'Learn' },
      { id: id(22), text: 'Grow' },
    ],
  },
  {
    id: id(3),
    text: 'What do you follow?',
    showIf: null,
    options: [
      { id: id(31), text: 'Crypto' },
      { id: id(32), text: 'Stocks' },
    ],
  },
]

function renderStep(questions = QUESTIONS) {
  const onContinue = vi.fn()
  renderWithIntl(
    <QuestionsStep questions={{ ok: true, data: questions }} onContinue={onContinue} />,
  )
  return { onContinue }
}

const group = (name: string) => screen.queryByRole('radiogroup', { name })
const pick = (name: string) => userEvent.click(screen.getByRole('radio', { name }))
const see = () => screen.getByRole('button', { name: 'See my hint' })

describe('QuestionsStep (specs/onboarding OB3-05 to OB3-08)', () => {
  beforeEach(() => {
    action.saveOnboardingAnswers.mockReset()
    action.saveOnboardingAnswers.mockResolvedValue({ ok: true, data: null })
  })

  it('shows each question as a radio group, with the game notice (OB3-05, OB3-07)', () => {
    renderStep()
    expect(group('How long have you invested?')).toBeInTheDocument()
    expect(group('What do you follow?')).toBeInTheDocument()
    expect(screen.getByText(/it’s a game/i)).toBeInTheDocument()
  })

  it('shows a question only while its condition holds, and drops its answer after (OB3-05)', async () => {
    renderStep()
    expect(group('What are you after?')).not.toBeInTheDocument()

    await pick('Just starting')
    expect(group('What are you after?')).toBeInTheDocument()
    await pick('Grow')

    await pick('Years')
    expect(group('What are you after?')).not.toBeInTheDocument()
    await pick('Just starting')
    expect(screen.getByRole('radio', { name: 'Grow' })).not.toBeChecked()
  })

  it('waits for every visible question before saving, and says so (OB3-06)', async () => {
    renderStep()
    await pick('Years')
    expect(see()).toHaveAttribute('aria-disabled', 'true')
    await userEvent.click(see())
    expect(action.saveOnboardingAnswers).not.toHaveBeenCalled()
    expect(see()).toHaveAccessibleDescription(/answer every question/i)
  })

  it('saves the visible answers and shows the hint, its title focused (OB3-06, OB3-07)', async () => {
    const { onContinue } = renderStep()
    await pick('Just starting')
    await pick('Learn')
    await pick('Stocks')
    await userEvent.click(see())

    expect(action.saveOnboardingAnswers).toHaveBeenCalledWith({
      answers: [
        { questionId: id(1), optionId: id(11) },
        { questionId: id(2), optionId: id(21) },
        { questionId: id(3), optionId: id(32) },
      ],
    })
    const title = await screen.findByRole('heading', { name: 'You resemble a great investor' })
    expect(title).toHaveFocus()
    expect(screen.getByText('Soon you’ll be able to find out who.')).toBeInTheDocument()
    expect(screen.getByText(/it’s a game/i)).toBeInTheDocument()

    await userEvent.click(screen.getByRole('button', { name: 'Continue' }))
    expect(onContinue).toHaveBeenCalledOnce()
  })

  it('redoes the questions with the answers chosen, and saves them again (OB3-07b)', async () => {
    renderStep()
    await pick('Just starting')
    await pick('Learn')
    await pick('Stocks')
    await userEvent.click(see())
    await screen.findByRole('heading', { name: 'You resemble a great investor' })

    await userEvent.click(screen.getByRole('button', { name: 'Redo' }))
    // Back with the answers, the focus on the first one (Redo left the DOM).
    expect(screen.getByRole('radio', { name: 'Just starting' })).toBeChecked()
    expect(screen.getByRole('radio', { name: 'Learn' })).toBeChecked()
    expect(screen.getByRole('radio', { name: 'Just starting' })).toHaveFocus()

    await pick('Crypto')
    await userEvent.click(see())
    expect(action.saveOnboardingAnswers).toHaveBeenLastCalledWith({
      answers: [
        { questionId: id(1), optionId: id(11) },
        { questionId: id(2), optionId: id(21) },
        { questionId: id(3), optionId: id(31) },
      ],
    })
    expect(
      await screen.findByRole('heading', { name: 'You resemble a great investor' }),
    ).toBeInTheDocument()
  })

  it('marks the refused question and keeps the rest (OB3-06)', async () => {
    action.saveOnboardingAnswers.mockResolvedValue({
      ok: false,
      error: 'onboarding.questions.errors.invalid',
      fieldErrors: { [id(3)]: ['onboarding.questions.errors.invalid'] },
    })
    renderStep()
    await pick('Years')
    await pick('Crypto')
    await userEvent.click(see())

    const refused = await screen.findByText('That answer is no longer available. Pick another one.')
    expect(group('What do you follow?')).toHaveAttribute('aria-invalid', 'true')
    expect(group('What do you follow?')).toHaveAccessibleDescription(refused.textContent ?? '')
    expect(group('How long have you invested?')).not.toHaveAttribute('aria-invalid')
    expect(screen.getByRole('radio', { name: 'Years' })).toBeChecked()

    await pick('Stocks')
    expect(group('What do you follow?')).not.toHaveAttribute('aria-invalid')
  })

  it('says another failure on top, keeping what was chosen (OB3-06)', async () => {
    action.saveOnboardingAnswers.mockResolvedValue({ ok: false, error: 'api.errors.UNAVAILABLE' })
    renderStep()
    await pick('Years')
    await pick('Crypto')
    await userEvent.click(see())

    expect(await screen.findByRole('alert')).toHaveTextContent(/couldn’t save your answers/i)
    expect(screen.getByRole('radio', { name: 'Crypto' })).toBeChecked()
    expect(screen.queryByRole('heading', { name: /great investor/i })).not.toBeInTheDocument()
  })

  it('skips without saving (OB3-08)', async () => {
    const { onContinue } = renderStep()
    await pick('Years')
    await userEvent.click(screen.getByRole('button', { name: 'Skip' }))
    expect(onContinue).toHaveBeenCalledOnce()
    expect(action.saveOnboardingAnswers).not.toHaveBeenCalled()
  })

  it('goes on when the questions did not load', async () => {
    const onContinue = vi.fn()
    renderWithIntl(<QuestionsStep questions={{ ok: false }} onContinue={onContinue} />)
    expect(screen.getByText(/couldn’t load the questions/i)).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Continue' }))
    expect(onContinue).toHaveBeenCalledOnce()
  })

  it('waits while the onboarding ends', async () => {
    const onContinue = vi.fn()
    renderWithIntl(
      <QuestionsStep questions={{ ok: true, data: QUESTIONS }} onContinue={onContinue} busy />,
    )
    const skip = screen.getByRole('button', { name: 'Skip' })
    expect(skip).toHaveAttribute('aria-disabled', 'true')
    await userEvent.click(skip)
    expect(onContinue).not.toHaveBeenCalled()
  })
})
