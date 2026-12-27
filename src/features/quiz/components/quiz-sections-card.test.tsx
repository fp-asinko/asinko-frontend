import { screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { renderWithIntl } from '@/test/render-with-intl'
import { QuizSectionsCard } from './quiz-sections-card'

const sections = [
  { slug: 'horizon', name: 'Your horizon', size: 10, answered: 10, current: false },
  { slug: 'risk', name: 'Your risk', size: 10, answered: 3, current: true },
  { slug: 'crowd', name: 'The crowd', size: 10, answered: 0, current: false },
]

describe('QuizSectionsCard (QZ-23)', () => {
  it('lists each section with how many are answered, in order', () => {
    renderWithIntl(<QuizSectionsCard sections={sections} />)
    const items = within(screen.getByRole('region', { name: 'Your progress' })).getAllByRole(
      'listitem',
    )
    expect(items.map((each) => each.textContent)).toEqual([
      'Your horizon10 of 10',
      'Your risk3 of 10',
      'The crowd0 of 10',
    ])
  })

  it('marks the section of the shown question as the current step', () => {
    renderWithIntl(<QuizSectionsCard sections={sections} />)
    const items = screen.getAllByRole('listitem')
    expect(items[1]).toHaveAttribute('aria-current', 'step')
    expect(items[0]).not.toHaveAttribute('aria-current')
  })

  it('says a finished section with its count for the screen reader, under a ✓', () => {
    renderWithIntl(<QuizSectionsCard sections={sections} />)
    expect(screen.getByText('10 of 10')).toHaveClass('sr-only')
    expect(screen.getByText('3 of 10')).not.toHaveClass('sr-only')
  })

  it('shows nothing without sections', () => {
    renderWithIntl(<QuizSectionsCard sections={[]} />)
    expect(screen.queryByRole('region')).not.toBeInTheDocument()
  })
})
