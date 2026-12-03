import { screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { renderWithIntl } from '@/test/render-with-intl'
import { ThesisClaim } from './thesis-claim'

vi.mock('@/i18n/navigation', () => import('@/test/navigation-mock'))

const CLAIM = 'NVDA closes above $240 by year end'
const BET = {
  symbol: 'NVDA',
  target: { direction: 'above' as const, price: 240 },
  deadline: '2026-12-31T12:00:00.000Z',
}

describe('ThesisClaim (specs/thesis-ticket TK-09)', () => {
  it('is the card’s h2 and links to the thesis’s page', () => {
    renderWithIntl(<ThesisClaim claim={CLAIM} bet={BET} titleId="claim-1" href="/thesis/1" />)
    const heading = screen.getByRole('heading', { level: 2, name: CLAIM })
    expect(heading).toHaveAttribute('id', 'claim-1')
    expect(screen.getByRole('link', { name: CLAIM })).toHaveAttribute('href', '/thesis/1')
  })

  it('is the page’s h1, whole and without a link', () => {
    renderWithIntl(<ThesisClaim claim={CLAIM} bet={BET} titleId="claim-1" heading="h1" />)
    const heading = screen.getByRole('heading', { level: 1, name: CLAIM })
    expect(heading).not.toHaveClass('line-clamp-2')
    expect(screen.queryByRole('link')).not.toBeInTheDocument()
  })

  it('can be an h3', () => {
    renderWithIntl(<ThesisClaim claim={CLAIM} bet={BET} titleId="claim-1" heading="h3" />)
    expect(screen.getByRole('heading', { level: 3, name: CLAIM })).toBeInTheDocument()
  })

  it('without a claim, its hidden title says the bet (specs/backend-answer-1125 BB-03)', () => {
    renderWithIntl(<ThesisClaim claim={null} bet={BET} titleId="claim-1" href="/thesis/1" />)
    const heading = screen.getByRole('heading', { level: 2, name: /^\$NVDA above \$240/ })
    expect(heading).toHaveClass('sr-only')
  })
})
