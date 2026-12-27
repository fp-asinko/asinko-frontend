import { screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { renderWithIntl } from '@/test/render-with-intl'
import { QuizSections } from './quiz-sections'

const sections = [
  { slug: 'risk', name: 'Risk', size: 3, answered: 3, current: false },
  { slug: 'horizon', name: 'Horizon', size: 3, answered: 1, current: true },
  { slug: 'style', name: 'Style', size: 3, answered: 0, current: false },
]

describe('QuizSections (specs/investor-quiz QZ-05)', () => {
  it('is one progress bar for the screen reader, with the question number', () => {
    renderWithIntl(
      <QuizSections
        sections={sections}
        label="Your progress"
        valueText="Question 5 of 9"
        current={5}
        total={9}
      />,
    )
    const bar = screen.getByRole('progressbar', { name: 'Your progress' })
    expect(bar).toHaveAttribute('aria-valuetext', 'Question 5 of 9')
    expect(bar).toHaveAttribute('aria-valuenow', '5')
    expect(bar).toHaveAttribute('aria-valuemax', '9')
  })

  it('names each section, the current one also under the bar for phones', () => {
    renderWithIntl(
      <QuizSections sections={sections} label="Your progress" valueText="" current={5} total={9} />,
    )
    expect(screen.getAllByText('Horizon')).toHaveLength(2)
    expect(screen.getAllByText('Risk')).toHaveLength(1)
    expect(screen.getAllByText('Style')).toHaveLength(1)
  })
})
