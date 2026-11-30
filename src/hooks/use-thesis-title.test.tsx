import { screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { renderWithIntl } from '@/test/render-with-intl'
import type { ThesisBet } from '@/lib/theses/bet'
import { useThesisTitle } from './use-thesis-title'

const BET: ThesisBet = {
  symbol: 'BTC',
  target: { direction: 'above', price: 150000 },
  deadline: '2027-11-04T12:00:00.000Z',
}

function Title({ claim, bet }: { claim: string | null; bet: ThesisBet }) {
  return <p>{useThesisTitle(claim, bet)}</p>
}

describe('useThesisTitle (P-042, specs/backend-answer-1125 BB-03)', () => {
  it('is the claim when there is one', () => {
    renderWithIntl(<Title claim="BTC prints a new all-time high" bet={BET} />)
    expect(screen.getByText('BTC prints a new all-time high')).toBeInTheDocument()
  })

  it('names a thesis without a claim by its bet', () => {
    renderWithIntl(<Title claim={null} bet={BET} />)
    expect(screen.getByText('$BTC above $150,000 by Nov 4, 2027')).toBeInTheDocument()
  })
})
