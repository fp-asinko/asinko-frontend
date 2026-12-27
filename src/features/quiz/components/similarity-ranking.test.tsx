import { screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { renderWithIntl } from '@/test/render-with-intl'
import { SimilarityRanking } from './similarity-ranking'

describe('SimilarityRanking (specs/investor-quiz QZ-11)', () => {
  it('lists the closest in order with how alike', () => {
    renderWithIntl(
      <SimilarityRanking
        ranking={[
          { slug: 'a', name: 'Warren', pct: 88 },
          { slug: 'b', name: 'Cathie', pct: 71 },
        ]}
      />,
    )
    expect(screen.getByRole('heading', { name: 'Your ranking of look-alikes' }))
    const items = screen.getAllByRole('listitem')
    expect(items[0]).toHaveTextContent('Warren88% alike')
    expect(items[1]).toHaveTextContent('Cathie71% alike')
  })

  it('draws as a card of the right column, with its own heading id each time', () => {
    const ranking = [{ slug: 'a', name: 'Warren', pct: 88 }]
    renderWithIntl(
      <>
        <SimilarityRanking ranking={ranking} />
        <SimilarityRanking ranking={ranking} variant="aside" />
      </>,
    )
    const [page, aside] = screen.getAllByRole('region', { name: 'Your ranking of look-alikes' })
    expect(page?.getAttribute('aria-labelledby')).not.toBe(aside?.getAttribute('aria-labelledby'))
    expect(within(aside!).getByText('88%', { exact: true })).toHaveAttribute('aria-hidden')
    expect(within(aside!).getByText('88% alike')).toHaveClass('sr-only')
  })
})
