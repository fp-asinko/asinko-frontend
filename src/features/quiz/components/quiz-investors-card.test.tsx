import { screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { renderWithIntl } from '@/test/render-with-intl'
import { QuizInvestorsCard } from './quiz-investors-card'

describe('QuizInvestorsCard (specs/investor-quiz QZ-22)', () => {
  it('shows a "?" per investor and how many, never a name', () => {
    const { container } = renderWithIntl(<QuizInvestorsCard count={10} />)
    const card = screen.getByRole('region', { name: 'Which one are you?' })
    expect(card).toHaveTextContent(
      '10 great investors. At the end you’ll know which one you’re like.',
    )
    expect(container.querySelectorAll('[data-slot=mystery-mark]')).toHaveLength(10)
  })

  it('speaks Spanish', () => {
    renderWithIntl(<QuizInvestorsCard count={4} />, { locale: 'es' })
    expect(screen.getByRole('heading', { name: '¿Cuál de ellos eres?' })).toBeInTheDocument()
    expect(screen.getByText('4 grandes inversores. Al final sabrás a cuál te pareces.'))
  })
})
