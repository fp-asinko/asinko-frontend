import { screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { renderWithIntl } from '@/test/render-with-intl'
import { DuelsBanner } from './duels-banner'
import { LiveBanner } from './live-banner'
import { PromoCarousel } from './promo-carousel'

describe('The right column banners (specs/promo-carousel)', () => {
  it('announces Duels and Live, coming soon, without a link (PC-01, PC-02)', () => {
    renderWithIntl(
      <>
        <DuelsBanner />
        <LiveBanner />
      </>,
    )
    expect(screen.getByRole('region', { name: 'Call it. Beat them.' })).toHaveTextContent(
      'DuelsComing soon',
    )
    expect(
      screen.getByRole('region', { name: 'Markets move. Talk it through, live.' }),
    ).toHaveTextContent('LiveComing soon')
    expect(screen.queryByRole('link')).toBeNull()
  })

  it('turns Tokens, Duels and Live, Tokens first (PC-04)', () => {
    renderWithIntl(<PromoCarousel tokens={<section aria-label="Tokens" />} />)
    const slides = screen.getAllByRole('group', { hidden: true })
    expect(slides).toHaveLength(3)
    expect(slides[0]).not.toHaveAttribute('inert')
    expect(slides[1]).toHaveAttribute('inert')
    expect(screen.getByRole('region', { name: 'Announcements' })).toBeInTheDocument()
  })
})
