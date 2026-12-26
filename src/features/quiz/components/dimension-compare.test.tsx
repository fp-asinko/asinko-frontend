import { screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { renderWithIntl } from '@/test/render-with-intl'
import { DimensionCompare } from './dimension-compare'

describe('DimensionCompare (specs/investor-quiz QZ-11)', () => {
  it('shows each dimension with its ends and both values in words', () => {
    renderWithIntl(
      <DimensionCompare
        investorName="Warren"
        dimensions={[
          {
            slug: 'risk',
            name: 'Risk',
            leftLabel: 'Cautious',
            rightLabel: 'Bold',
            you: 70,
            investor: 80,
          },
        ]}
      />,
    )
    expect(screen.getByRole('heading', { level: 2, name: 'You and your investor' }))
    const row = screen.getByRole('listitem')
    expect(within(row).getByText('Risk')).toBeInTheDocument()
    expect(within(row).getByText('You: 70. Warren: 80.')).toHaveClass('sr-only')
    expect(within(row).getByText('Cautious')).toBeInTheDocument()
    expect(within(row).getByText('Bold')).toBeInTheDocument()
  })
})
