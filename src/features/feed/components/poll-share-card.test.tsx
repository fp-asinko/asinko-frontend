import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { PollShareCard, type PollShareCardData } from './poll-share-card'

const data = (overrides: Partial<PollShareCardData> = {}): PollShareCardData => ({
  logoSrc: 'data:image/svg+xml;base64,AAAA',
  question: 'Where does $BTC close 2026?',
  options: [
    { label: 'Above 150K', share: 0.5, percent: '50%', leading: true },
    { label: '100K to 150K', share: 0.3, percent: '30%', leading: false },
    { label: 'Below 100K', share: 0.2, percent: '20%', leading: false },
  ],
  more: '1 more option',
  community: { handle: '$BTC', colorKey: 'btc', person: false },
  author: '@maria',
  stats: '1,787 votes',
  ...overrides,
})

describe('PollShareCard (specs/share-cards SC-10, SC-11)', () => {
  it('shows the question, three options with their shares, the leading one bold', () => {
    render(<PollShareCard {...data()} />)
    expect(screen.getByText('Where does $BTC close 2026?')).toBeInTheDocument()
    expect(screen.getByText('50%')).toBeInTheDocument()
    expect(screen.getByText('Above 150K').parentElement).toHaveStyle({ fontWeight: '700' })
    expect(screen.getByText('Below 100K').parentElement).toHaveStyle({ fontWeight: '400' })
    expect(screen.getByText('1 more option')).toBeInTheDocument()
    expect(screen.getByText('@maria')).toBeInTheDocument()
    expect(screen.getByText('1,787 votes')).toBeInTheDocument()
  })

  it('shows the options alone while it has no results', () => {
    render(
      <PollShareCard
        {...data({
          options: [
            { label: 'Yes', share: null, percent: null, leading: false },
            { label: 'No', share: null, percent: null, leading: false },
          ],
          more: null,
        })}
      />,
    )
    expect(screen.getByText('Yes')).toBeInTheDocument()
    expect(screen.queryByText(/%/)).toBeNull()
  })
})
