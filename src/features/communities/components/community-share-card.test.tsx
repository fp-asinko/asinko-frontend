import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { CommunityShareCard, type CommunityShareCardData } from './community-share-card'

const data = (overrides: Partial<CommunityShareCardData> = {}): CommunityShareCardData => ({
  logoSrc: 'data:image/svg+xml;base64,AAAA',
  bannerSrc: null,
  avatarSrc: null,
  colorKey: 'macro',
  handle: '#macro',
  name: null,
  description: 'Rates, global liquidity and how they move crypto.',
  stats: [{ value: '9,640', label: 'members' }],
  market: null,
  ...overrides,
})

describe('CommunityShareCard (specs/share-cards SC-17, SC-18)', () => {
  it('shows a group’s handle, description and members', () => {
    render(<CommunityShareCard {...data()} />)
    expect(screen.getByText('#macro')).toBeInTheDocument()
    expect(screen.getByText(data().description!)).toBeInTheDocument()
    expect(screen.getByText('9,640')).toBeInTheDocument()
    expect(screen.getByText('members')).toBeInTheDocument()
  })

  it('adds an asset’s price and change, with its arrow and sign', () => {
    const { container } = render(
      <CommunityShareCard
        {...data({
          handle: '$BTC',
          name: 'Bitcoin',
          market: { price: '$97,430.12', change: '+2.14%', direction: 'up' },
        })}
      />,
    )
    expect(screen.getByText('Bitcoin')).toBeInTheDocument()
    expect(screen.getByText('$97,430.12')).toBeInTheDocument()
    expect(screen.getByText('+2.14%')).toHaveStyle({ color: '#17853b' })
    expect(container.querySelector('path[d^="M12 20V5"]')).toBeInTheDocument()
  })

  it('shows a falling price in red with its arrow, and a price without change alone', () => {
    const { container, rerender } = render(
      <CommunityShareCard
        {...data({ market: { price: '$1.08', change: '−0.50%', direction: 'down' } })}
      />,
    )
    expect(screen.getByText('−0.50%')).toHaveStyle({ color: '#ce2c31' })
    expect(container.querySelector('path[d^="M12 4v15"]')).toBeInTheDocument()
    rerender(
      <CommunityShareCard
        {...data({ market: { price: '$1.08', change: null, direction: null } })}
      />,
    )
    expect(screen.getByText('$1.08')).toBeInTheDocument()
    expect(container.querySelector('path')).toBeNull()
  })
})
