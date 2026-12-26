import { screen } from '@testing-library/react'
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
})
