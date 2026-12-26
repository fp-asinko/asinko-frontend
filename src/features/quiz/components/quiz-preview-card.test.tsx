import { screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { renderWithIntl } from '@/test/render-with-intl'
import { QuizPreviewCard } from './quiz-preview-card'

describe('QuizPreviewCard (specs/investor-quiz QZ-09)', () => {
  it('says how alike, with the "?" and never a name', () => {
    const { container } = renderWithIntl(
      <QuizPreviewCard preview={{ pct: 64, blurLevel: 1, photoUrl: null }} />,
    )
    // Said as it changes: the focus is on the next question by then.
    expect(
      screen.getByText('You’re 64% like this investor').closest('[aria-live]'),
    ).toHaveAttribute('aria-live', 'polite')
    expect(screen.getByText('Answer more to see them better.')).toBeInTheDocument()
    expect(container.querySelector('[data-slot="mystery-mark"]')).toBeInTheDocument()
  })

  it('formats the percentage for the page language', () => {
    renderWithIntl(<QuizPreviewCard preview={{ pct: 64, blurLevel: 1, photoUrl: null }} />, {
      locale: 'es',
    })
    expect(screen.getByText('Te pareces en un 64 % a este inversor')).toBeInTheDocument()
  })
})
