import { screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { renderWithIntl } from '@/test/render-with-intl'
import { QuizTipsCard } from './quiz-tips-card'

describe('QuizTipsCard (QZ-23)', () => {
  it('says how to answer, with the length from the backend’s total', () => {
    renderWithIntl(<QuizTipsCard total={50} />)
    const card = screen.getByRole('region', { name: 'How to answer' })
    const items = within(card).getAllByRole('listitem')
    expect(items).toHaveLength(3)
    expect(card).toHaveTextContent('There are no right answers')
    expect(card).toHaveTextContent('about 10 minutes')
  })

  it('says one minute for a short quiz', () => {
    renderWithIntl(<QuizTipsCard total={3} />)
    expect(screen.getByText(/about 1 minute\b/)).toBeInTheDocument()
  })
})
