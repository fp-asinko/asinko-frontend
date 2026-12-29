import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { ThesisShareCard, type ThesisShareCardData } from './thesis-share-card'

const data = (overrides: Partial<ThesisShareCardData> = {}): ThesisShareCardData => ({
  logoSrc: 'data:image/svg+xml;base64,AAAA',
  claim: 'BTC will close above $150K before December 2026',
  community: { handle: '$BTC', colorKey: 'btc', person: false },
  asset: { label: 'Asset', symbol: 'BTC', logoSrc: null },
  conviction: { label: 'Conviction', level: 3, name: 'High' },
  target: { label: 'Target', direction: 'above', value: 'Above $150,000' },
  standing: { label: 'Deadline', value: 'Mar 23, 2027 · in 3 months' },
  state: 'open',
  stamp: null,
  byline: ['@maria', '74% accuracy'],
  ...overrides,
})

describe('ThesisShareCard (specs/share-cards SC-12, SC-13)', () => {
  it('shows the claim and the ticket: asset, conviction, target and deadline', () => {
    render(<ThesisShareCard {...data()} />)
    expect(screen.getByText(data().claim)).toBeInTheDocument()
    // Where it was posted, at the top, and the ticket's asset.
    expect(screen.getAllByText('$BTC')).toHaveLength(2)
    expect(screen.getByText('High')).toBeInTheDocument()
    expect(screen.getByText('Above $150,000')).toBeInTheDocument()
    expect(screen.getByText('Mar 23, 2027 · in 3 months')).toBeInTheDocument()
    expect(screen.getByText('74% accuracy')).toBeInTheDocument()
  })

  it('says the target’s way in words and an arrow, not only in green', () => {
    const { container } = render(<ThesisShareCard {...data()} />)
    expect(screen.getByText('Above $150,000').parentElement).toHaveStyle({ color: '#168239' })
    expect(container.querySelector('path[d^="M12 20V5"]')).toBeInTheDocument()
  })

  it('stamps a closed thesis with its state and a mark', () => {
    const { container } = render(
      <ThesisShareCard
        {...data({
          state: 'incorrect',
          stamp: 'Incorrect',
          standing: { label: 'Result', value: 'Incorrect on Sep 28, 2026' },
          target: { label: 'Target', direction: 'below', value: 'Below $50,000' },
        })}
      />,
    )
    expect(screen.getByText('Incorrect')).toBeInTheDocument()
    expect(screen.getByText('Incorrect on Sep 28, 2026')).toBeInTheDocument()
    expect(container.querySelector('path[d^="M6 6l12"]')).toBeInTheDocument()
  })

  it('leaves the asset and the target out of a qualitative thesis', () => {
    render(<ThesisShareCard {...data({ asset: null, target: null })} />)
    expect(screen.queryByText('Asset')).toBeNull()
    expect(screen.queryByText('Target')).toBeNull()
    expect(screen.getByText('High')).toBeInTheDocument()
  })
})
