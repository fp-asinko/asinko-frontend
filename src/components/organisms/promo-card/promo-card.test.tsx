import { render, screen } from '@testing-library/react'
import { StarIcon } from 'lucide-react'
import { describe, expect, it } from 'vitest'
import { PromoCard } from './promo-card'

describe('PromoCard (specs/promo-carousel PC-01)', () => {
  it('is a region named by its title, with its label and pill, and no link', () => {
    const { container } = render(
      <PromoCard
        label="Duels"
        icon={StarIcon}
        badge="Coming soon"
        title="Call it. Beat them."
        illustration={<svg aria-hidden />}
      />,
    )
    const region = screen.getByRole('region', { name: 'Call it. Beat them.' })
    expect(region).toHaveTextContent('Duels')
    expect(region).toHaveTextContent('Coming soon')
    expect(screen.queryByRole('link')).toBeNull()
    for (const svg of container.querySelectorAll('svg')) expect(svg).toHaveAttribute('aria-hidden')
  })

  it('shows what goes under the title', () => {
    render(
      <PromoCard label="Tokens" icon={StarIcon} badge="Soon" title="Title" illustration={null}>
        <p>More</p>
      </PromoCard>,
    )
    expect(screen.getByText('More')).toBeInTheDocument()
  })
})
