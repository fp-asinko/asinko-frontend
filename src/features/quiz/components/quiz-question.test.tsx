import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { renderWithIntl } from '@/test/render-with-intl'
import { QuizQuestion } from './quiz-question'

const question = {
  id: 'q1',
  dimension: 'risk',
  text: 'A 30% drop would not make me sell.',
  options: [
    { id: 'o1', text: 'Disagree' },
    { id: 'o2', text: 'Agree' },
  ],
}

describe('QuizQuestion (specs/investor-quiz QZ-05 to QZ-07, QZ-17)', () => {
  it('is a radio group named by the question, in the backend order', async () => {
    const onChoose = vi.fn()
    renderWithIntl(
      <QuizQuestion
        question={question}
        position="Question 2 of 12"
        value={undefined}
        saving={false}
        error={null}
        onChoose={onChoose}
        onRetry={vi.fn()}
      />,
    )
    screen.getByRole('radiogroup', { name: question.text })
    expect(screen.getByText('Question 2 of 12')).toBeInTheDocument()
    // The first question: Previous shows, disabled.
    expect(screen.getByRole('button', { name: 'Previous' })).toBeDisabled()
    expect(screen.queryByRole('button', { name: 'Next' })).not.toBeInTheDocument()
    expect(screen.getAllByRole('radio').map((each) => each.closest('label')?.textContent)).toEqual([
      'Disagree',
      'Agree',
    ])
    await userEvent.click(screen.getByText('Agree'))
    expect(onChoose).toHaveBeenCalledWith('o2')
  })

  it('marks the saved answer and says an error on top, with what was chosen and a retry', async () => {
    const onRetry = vi.fn()
    renderWithIntl(
      <QuizQuestion
        question={question}
        position="Question 2 of 12"
        value="o1"
        saving={false}
        error="Nope"
        onChoose={vi.fn()}
        onRetry={onRetry}
        onNext={vi.fn()}
      />,
    )
    expect(screen.getByRole('radio', { name: 'Disagree' })).toBeChecked()
    expect(screen.getByRole('alert')).toHaveTextContent('Nope')
    expect(screen.getByRole('radiogroup')).toHaveAccessibleDescription('Nope')
    // With the error, retrying, not moving on.
    expect(screen.queryByRole('button', { name: 'Next' })).not.toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Try again' }))
    expect(onRetry).toHaveBeenCalledOnce()
  })

  it('moves on without saving with an answer already saved', async () => {
    const onNext = vi.fn()
    const onChoose = vi.fn()
    renderWithIntl(
      <QuizQuestion
        question={question}
        position="Question 2 of 12"
        value="o1"
        saving={false}
        error={null}
        onChoose={onChoose}
        onRetry={vi.fn()}
        onNext={onNext}
      />,
    )
    await userEvent.click(screen.getByRole('button', { name: 'Next' }))
    expect(onNext).toHaveBeenCalledOnce()
    expect(onChoose).not.toHaveBeenCalled()
  })

  it('waits while saving: no double send', async () => {
    const onChoose = vi.fn()
    renderWithIntl(
      <QuizQuestion
        question={question}
        position="Question 2 of 12"
        value="o1"
        saving
        error={null}
        onChoose={onChoose}
        onRetry={vi.fn()}
      />,
    )
    expect(screen.getByRole('status')).toHaveTextContent('Saving your answer…')
    await userEvent.click(screen.getByText('Agree'), { pointerEventsCheck: 0 })
    expect(onChoose).not.toHaveBeenCalled()
  })
})
