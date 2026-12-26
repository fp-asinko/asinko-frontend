import { screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { renderWithIntl } from '@/test/render-with-intl'
import { QuizPreviewCard } from './quiz-preview-card'

describe('QuizPreviewCard (specs/investor-quiz QZ-09)', () => {
  it('says how alike, with the "?" and never a name', () => {
    const { container } = renderWithIntl(
      <QuizPreviewCard preview={{ pct: 64, blurLevel: 1, photoUrl: null }} />,
    )
    expect(screen.getByRole('complementary')).toHaveTextContent('You’re 64% like this investor')
    expect(screen.getByText('Answer more to see them better.')).toBeInTheDocument()
    expect(container.querySelector('[data-slot="mystery-mark"]')).toBeInTheDocument()
  })
})
