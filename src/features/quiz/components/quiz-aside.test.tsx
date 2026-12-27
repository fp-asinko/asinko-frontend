import { act, screen } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import { renderWithIntl } from '@/test/render-with-intl'
import { publishQuizLive } from '../lib/quiz-live'
import { QuizAside } from './quiz-aside'

const waiting = { preview: null, answered: 2, total: 12, finished: false }

afterEach(() => {
  act(() => publishQuizLive(null))
})

describe('QuizAside (specs/investor-quiz § 5)', () => {
  it('waits for the preview with the "?" and how far you went', () => {
    renderWithIntl(<QuizAside initial={waiting} />)
    const panel = screen.getByRole('region', { name: 'Your preview' })
    expect(panel).toHaveTextContent('Who are you like?')
    expect(panel).toHaveTextContent('2 of 12 answered')
  })

  it('follows what the runner publishes, and is said as it changes', () => {
    renderWithIntl(<QuizAside initial={waiting} />)
    act(() =>
      publishQuizLive({
        preview: { pct: 64, blurLevel: 1, photoUrl: null },
        answered: 5,
        total: 12,
        finished: false,
      }),
    )
    const pct = screen.getByText('You’re 64% like this investor')
    expect(pct.closest('[aria-live]')).toHaveAttribute('aria-live', 'polite')
    expect(screen.getByText('5 of 12 answered')).toBeInTheDocument()
  })

  it('shows nothing with the result: the page shows it whole', () => {
    renderWithIntl(<QuizAside initial={{ ...waiting, finished: true }} />)
    expect(screen.queryByRole('region')).not.toBeInTheDocument()
  })
})
