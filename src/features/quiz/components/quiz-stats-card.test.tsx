import { screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { renderWithIntl } from '@/test/render-with-intl'
import { QuizStatsCard } from './quiz-stats-card'

const top = [
  { name: 'Warren Buffett', pct: 24 },
  { name: 'Satoshi Nakamoto', pct: 15 },
]

describe('QuizStatsCard (specs/investor-quiz QZ-22)', () => {
  it('says how many took it and who comes out most, with each share', () => {
    renderWithIntl(<QuizStatsCard completed={1240} top={top} />)
    const card = screen.getByRole('region', { name: 'Who has taken it' })
    expect(card).toHaveTextContent('1,240 people have taken it')
    const items = within(screen.getByRole('list', { name: 'Who comes out most' })).getAllByRole(
      'listitem',
    )
    expect(items.map((item) => item.textContent)).toEqual([
      'Warren Buffett24%',
      'Satoshi Nakamoto15%',
    ])
  })

  it('formats in the page language, with one person in the singular', () => {
    renderWithIntl(<QuizStatsCard completed={1} top={[]} />, { locale: 'es' })
    expect(screen.getByRole('region', { name: 'Quién ya lo hizo' })).toHaveTextContent(
      '1 persona ya lo hizo',
    )
    expect(screen.queryByRole('list')).not.toBeInTheDocument()
  })

  it('groups the thousands in Spanish too', () => {
    renderWithIntl(<QuizStatsCard completed={1240} top={top} />, { locale: 'es' })
    expect(screen.getByText('1.240')).toBeInTheDocument()
  })
})
