import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { router } from '@/test/navigation-mock'
import { renderWithIntl } from '@/test/render-with-intl'
import { readQuizLive } from '../lib/quiz-live'
import type { QuizContent, QuizProgress } from '../quiz.types'
import { QuizRunner } from './quiz-runner'

const mocks = vi.hoisted(() => ({ save: vi.fn(), restart: vi.fn(), openGate: vi.fn() }))
vi.mock('../actions/save-quiz-answer.action', () => ({ saveQuizAnswer: mocks.save }))
vi.mock('../actions/restart-quiz.action', () => ({ restartQuiz: mocks.restart }))
vi.mock('@/components/organisms/auth-gate', () => ({
  useAuthGate: () => ({ openGate: mocks.openGate }),
}))
vi.mock('@/i18n/navigation', () => import('@/test/navigation-mock'))

const content: QuizContent = {
  dimensions: [{ slug: 'risk', name: 'Risk', leftLabel: 'L', rightLabel: 'R' }],
  investorCount: 4,
  questions: ['First?', 'Second?', 'Third?'].map((text, i) => ({
    id: `q${i + 1}`,
    dimension: 'risk',
    text,
    options: [
      { id: `q${i + 1}-a`, text: 'No' },
      { id: `q${i + 1}-b`, text: 'Yes' },
    ],
  })),
}
const empty: QuizProgress = { answered: 0, total: 3, answers: {}, preview: null, result: null }
const result = {
  investor: { name: 'Warren', description: 'D', photoUrl: null, photoLicense: null },
  pct: 88,
  you: { risk: 70 },
  investorProfile: { risk: 80 },
  ranking: [{ slug: 'w', name: 'Warren', pct: 88 }],
}

/** The save answering the progress with `answers` (and its preview or result). */
const saved = (answers: Record<string, string>, extra: Partial<QuizProgress> = {}) => ({
  ok: true,
  data: { ...empty, answered: Object.keys(answers).length, answers, ...extra },
})

function renderRunner(progress: QuizProgress = empty) {
  return renderWithIntl(
    <QuizRunner content={content} initialProgress={progress} profilePath="/user/ana" />,
  )
}

beforeEach(() => {
  vi.clearAllMocks()
})

describe('QuizRunner (specs/investor-quiz § 5)', () => {
  it('starts on the cover with the game notice, and goes to the first question (QZ-03, QZ-10)', async () => {
    renderRunner()
    expect(screen.getByText('3 questions · about 1 minute')).toBeInTheDocument()
    expect(screen.getByText(/It’s a game/)).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Start' }))
    expect(screen.getByRole('heading', { level: 1, name: 'First?' })).toHaveFocus()
    expect(screen.getByRole('progressbar', { name: 'Your progress' })).toHaveAttribute(
      'aria-valuetext',
      'Question 1 of 3',
    )
    expect(screen.getByText(/It’s a game/)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Previous' })).toBeDisabled()
    // The quiz's length until the first answer, then what is saved.
    expect(screen.getByText('3 questions · about 1 minute')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Your profile' })).toHaveAttribute('href', '/user/ana')
  })

  it('resumes on the first open question (QZ-04)', () => {
    renderRunner({ ...empty, answered: 1, answers: { q1: 'q1-a' } })
    expect(screen.getByRole('heading', { level: 1, name: 'Second?' })).not.toHaveFocus()
    expect(screen.getByText('Saved · 1 of 3')).toBeInTheDocument()
    expect(screen.getByText('Question 2 of 3')).toBeInTheDocument()
  })

  it('saves the choice and moves on after a moment (QZ-06)', async () => {
    mocks.save.mockResolvedValue(saved({ q1: 'q1-b' }))
    renderRunner({ ...empty, answered: 0 })
    await userEvent.click(screen.getByRole('button', { name: 'Start' }))
    await userEvent.click(screen.getByText('Yes'))
    expect(mocks.save).toHaveBeenCalledWith({ questionId: 'q1', optionId: 'q1-b' })
    expect(screen.getByRole('radio', { name: 'Yes' })).toBeChecked()
    expect(await screen.findByRole('heading', { level: 1, name: 'Second?' })).toHaveFocus()
  })

  it('tells the right column its progress, and forgets it on leaving', async () => {
    mocks.save.mockResolvedValue(
      saved({ q1: 'q1-b' }, { preview: { pct: 61, blurLevel: 1, photoUrl: null } }),
    )
    const view = renderRunner()
    expect(readQuizLive()).toMatchObject({ preview: null, answered: 0, total: 3, screen: 'cover' })
    await userEvent.click(screen.getByRole('button', { name: 'Start' }))
    expect(readQuizLive()).toMatchObject({ answered: 0, screen: 'question' })
    await userEvent.click(screen.getByText('Yes'))
    await screen.findByRole('heading', { level: 1, name: 'Second?' })
    expect(readQuizLive()).toMatchObject({ preview: { pct: 61 }, answered: 1 })
    expect(readQuizLive()?.sections.reduce((sum, each) => sum + each.answered, 0)).toBe(1)
    view.unmount()
    expect(readQuizLive()).toBeNull()
  })

  it('clears the router cache when leaving after a save, not without one', async () => {
    const quiet = renderRunner()
    quiet.unmount()
    expect(router.refresh).not.toHaveBeenCalled()

    mocks.save.mockResolvedValue(saved({ q1: 'q1-b' }))
    const answered = renderRunner()
    await userEvent.click(screen.getByRole('button', { name: 'Start' }))
    await userEvent.click(screen.getByText('Yes'))
    await screen.findByRole('heading', { level: 1, name: 'Second?' })
    expect(router.refresh).not.toHaveBeenCalled()
    answered.unmount()
    expect(router.refresh).toHaveBeenCalledTimes(1)
  })

  it('goes back with the answer marked, and saves a change (QZ-07)', async () => {
    mocks.save.mockResolvedValue(saved({ q1: 'q1-a', q2: 'q2-b' }))
    renderRunner({ ...empty, answered: 1, answers: { q1: 'q1-b' } })
    await userEvent.click(screen.getByRole('button', { name: 'Previous' }))
    expect(screen.getByRole('heading', { level: 1, name: 'First?' })).toHaveFocus()
    expect(screen.getByRole('radio', { name: 'Yes' })).toBeChecked()
    await userEvent.click(screen.getByText('No'))
    expect(mocks.save).toHaveBeenCalledWith({ questionId: 'q1', optionId: 'q1-a' })
    expect(await screen.findByRole('heading', { level: 1, name: 'Third?' })).toBeInTheDocument()
  })

  it('stays with the choice and the error when saving fails (QZ-06)', async () => {
    mocks.save.mockResolvedValue({ ok: false, error: 'quiz.errors.save' })
    renderRunner({ ...empty, answered: 1, answers: { q1: 'q1-b' } })
    await userEvent.click(screen.getByText('No'))
    expect(await screen.findByRole('alert')).toHaveTextContent('We couldn’t save your answer.')
    expect(screen.getByRole('heading', { level: 1, name: 'Second?' })).toBeInTheDocument()
    expect(screen.getByRole('radio', { name: 'No' })).toBeChecked()
    expect(mocks.openGate).not.toHaveBeenCalled()

    // The chosen radio says nothing when tapped again: Try again saves it once more.
    mocks.save.mockResolvedValue(saved({ q1: 'q1-b', q2: 'q2-a' }))
    await userEvent.click(screen.getByRole('button', { name: 'Try again' }))
    expect(mocks.save).toHaveBeenLastCalledWith({ questionId: 'q2', optionId: 'q2-a' })
    expect(await screen.findByRole('heading', { level: 1, name: 'Third?' })).toHaveFocus()
  })

  it('goes on after Back without changing the answer, and waits while saving (QZ-07)', async () => {
    renderRunner({ ...empty, answered: 2, answers: { q1: 'q1-b', q2: 'q2-a' } })
    expect(screen.queryByRole('button', { name: 'Next' })).not.toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Previous' }))
    await userEvent.click(screen.getByRole('button', { name: 'Next' }))
    expect(screen.getByRole('heading', { level: 1, name: 'Third?' })).toHaveFocus()
    expect(mocks.save).not.toHaveBeenCalled()

    mocks.save.mockReturnValue(new Promise(() => {}))
    await userEvent.click(screen.getByText('Yes'))
    expect(screen.getByRole('button', { name: 'Previous' })).toHaveAttribute(
      'aria-disabled',
      'true',
    )
    expect(screen.getByRole('status')).toHaveTextContent('Saving your answer…')
  })

  it('opens the account modal when the session is gone', async () => {
    mocks.save.mockResolvedValue({ ok: false, error: 'api.errors.UNAUTHENTICATED' })
    renderRunner({ ...empty, answered: 1, answers: { q1: 'q1-b' } })
    await userEvent.click(screen.getByText('No'))
    expect(await screen.findByRole('alert')).toBeInTheDocument()
    expect(mocks.openGate).toHaveBeenCalledWith('login')
  })

  it('shows the preview the save brings (QZ-09)', async () => {
    mocks.save.mockResolvedValue(
      saved({ q1: 'q1-b', q2: 'q2-b' }, { preview: { pct: 61, blurLevel: 2, photoUrl: null } }),
    )
    renderRunner({ ...empty, answered: 1, answers: { q1: 'q1-b' } })
    await userEvent.click(screen.getByText('Yes'))
    expect(await screen.findByText('You’re 61% like this investor')).toBeInTheDocument()
  })

  it('shows the result after the last answer, and redoes from the first question (QZ-11, QZ-12)', async () => {
    mocks.save.mockResolvedValue(saved({ q1: 'a', q2: 'b', q3: 'c' }, { result }))
    mocks.restart.mockResolvedValue({ ok: true, data: null })
    renderRunner({ ...empty, answered: 2, answers: { q1: 'q1-a', q2: 'q2-a' } })
    await userEvent.click(screen.getByText('Yes'))
    expect(await screen.findByRole('heading', { level: 1, name: 'Warren' })).toHaveFocus()
    await userEvent.click(screen.getByRole('button', { name: 'Redo the quiz' }))
    await userEvent.click(await screen.findByRole('button', { name: 'Redo' }))
    expect(await screen.findByRole('heading', { level: 1, name: 'First?' })).toBeInTheDocument()
    expect(screen.getByRole('radio', { name: 'Yes' })).not.toBeChecked()
  })
})
