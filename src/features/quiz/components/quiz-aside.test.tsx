import { act, screen } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import { renderWithIntl } from '@/test/render-with-intl'
import { publishQuizLive } from '../lib/quiz-live'
import { QuizAside } from './quiz-aside'

const sections = [
  { slug: 'horizon', name: 'Your horizon', size: 6, answered: 2, current: true },
  { slug: 'risk', name: 'Your risk', size: 6, answered: 0, current: false },
]
const waiting = { preview: null, answered: 2, total: 12, sections, screen: 'question' as const }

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
        sections,
        screen: 'question',
      }),
    )
    const pct = screen.getByText('You’re 64% like this investor')
    expect(pct.closest('[aria-live]')).toHaveAttribute('aria-live', 'polite')
    expect(screen.getByText('5 of 12 answered')).toBeInTheDocument()
  })

  it("shows each section's progress under the panel (QZ-23)", () => {
    renderWithIntl(<QuizAside initial={waiting} />)
    const card = screen.getByRole('region', { name: 'Your progress' })
    expect(card).toHaveTextContent('Your horizon')
    expect(card).toHaveTextContent('2 of 6')
  })

  it.each(['cover', 'result'] as const)(
    'leaves the panel out on the %s: the page has its own',
    (screenName) => {
      renderWithIntl(<QuizAside initial={{ ...waiting, screen: screenName }} />)
      expect(screen.queryByRole('region')).not.toBeInTheDocument()
    },
  )

  it('shows what the cover and the result bring instead (QZ-22), and the panel after Start', () => {
    const slots = { cover: <p>Cover cards</p>, result: <p>Result banner</p> }
    const view = renderWithIntl(
      <QuizAside initial={{ ...waiting, answered: 0, screen: 'cover' }} {...slots} />,
    )
    expect(screen.getByText('Cover cards')).toBeInTheDocument()
    view.unmount()
    renderWithIntl(<QuizAside initial={{ ...waiting, screen: 'result' }} {...slots} />)
    expect(screen.getByText('Result banner')).toBeInTheDocument()
    expect(screen.queryByText('Cover cards')).not.toBeInTheDocument()
    act(() => publishQuizLive({ ...waiting, answered: 0, screen: 'question' }))
    expect(screen.getByRole('region', { name: 'Your preview' })).toBeInTheDocument()
    expect(screen.queryByText('Result banner')).not.toBeInTheDocument()
    act(() => publishQuizLive(null))
  })
})
