import { act, screen } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import { renderWithIntl } from '@/test/render-with-intl'
import { publishQuizLive } from '../lib/quiz-live'
import { QuizAside } from './quiz-aside'

const waiting = {
  preview: null,
  answered: 2,
  total: 12,
  ranking: null,
  screen: 'question' as const,
}
const ranking = [
  { slug: 'a', name: 'Warren', pct: 88 },
  { slug: 'b', name: 'Cathie', pct: 71 },
]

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
        ranking: null,
        screen: 'question',
      }),
    )
    const pct = screen.getByText('You’re 64% like this investor')
    expect(pct.closest('[aria-live]')).toHaveAttribute('aria-live', 'polite')
    expect(screen.getByText('5 of 12 answered')).toBeInTheDocument()
  })

  it('shows what the questions bring under the panel (QZ-23)', () => {
    renderWithIntl(<QuizAside initial={waiting} question={<p>How to answer card</p>} />)
    expect(screen.getByRole('region', { name: 'Your preview' })).toBeInTheDocument()
    expect(screen.getByText('How to answer card')).toBeInTheDocument()
  })

  it.each(['cover', 'result'] as const)(
    'leaves the panel out on the %s: the page has its own',
    (screenName) => {
      renderWithIntl(<QuizAside initial={{ ...waiting, screen: screenName }} />)
      expect(screen.queryByRole('region')).not.toBeInTheDocument()
    },
  )

  it("shows the result's ranking with the result, without the banner (QZ-11)", () => {
    renderWithIntl(<QuizAside initial={{ ...waiting, ranking, screen: 'result' }} />)
    const card = screen.getByRole('region', { name: 'Your ranking of look-alikes' })
    expect(card).toHaveTextContent('Warren')
    expect(card).toHaveTextContent('88% alike')
    expect(card).not.toHaveTextContent('Tokens')
  })

  it('adds what the result brings under the ranking (QZ-11): who has taken it', () => {
    renderWithIntl(
      <QuizAside initial={{ ...waiting, ranking, screen: 'result' }} result={<p>Stats card</p>} />,
    )
    expect(screen.getByRole('region', { name: 'Your ranking of look-alikes' })).toBeInTheDocument()
    expect(screen.getByText('Stats card')).toBeInTheDocument()
  })

  it('shows what the cover and the result bring instead (QZ-22), and the panel after Start', () => {
    const slots = { cover: <p>Cover cards</p> }
    const view = renderWithIntl(
      <QuizAside initial={{ ...waiting, answered: 0, screen: 'cover' }} {...slots} />,
    )
    expect(screen.getByText('Cover cards')).toBeInTheDocument()
    view.unmount()
    renderWithIntl(<QuizAside initial={{ ...waiting, ranking, screen: 'result' }} {...slots} />)
    expect(screen.getByRole('region', { name: 'Your ranking of look-alikes' })).toBeInTheDocument()
    expect(screen.queryByText('Cover cards')).not.toBeInTheDocument()
    act(() => publishQuizLive({ ...waiting, answered: 0, screen: 'question' }))
    expect(screen.getByRole('region', { name: 'Your preview' })).toBeInTheDocument()
    expect(screen.queryByRole('region', { name: /ranking/ })).not.toBeInTheDocument()
    act(() => publishQuizLive(null))
  })
})
