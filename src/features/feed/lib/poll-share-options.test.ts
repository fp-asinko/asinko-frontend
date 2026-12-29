// @vitest-environment node
import { describe, expect, it } from 'vitest'
import type { PollOption } from '../feed.types'
import { pollShareOptions } from './poll-share-options'

const option = (label: string, votes: number | null, share: number | null): PollOption => ({
  id: label,
  label,
  votes,
  share,
})

describe('pollShareOptions (specs/share-cards SC-10)', () => {
  it('shows the three with most votes, the leading one marked, and counts the rest', () => {
    const { shown, hidden } = pollShareOptions([
      option('BTC', 10, 0.1),
      option('ETH', 50, 0.5),
      option('SOL', 30, 0.3),
      option(' Gold ', 6, 0.06),
      option('Cash', 4, 0.04),
    ])
    expect(shown).toEqual([
      { label: 'ETH', share: 0.5, leading: true },
      { label: 'SOL', share: 0.3, leading: false },
      { label: 'BTC', share: 0.1, leading: false },
    ])
    expect(hidden).toBe(2)
  })

  it('marks no leader on a tie at the top', () => {
    const { shown } = pollShareOptions([option('Yes', 5, 0.5), option('No', 5, 0.5)])
    expect(shown.map((o) => o.leading)).toEqual([false, false])
  })

  it('keeps the order and no shares while the results are hidden or without votes', () => {
    expect(pollShareOptions([option('Yes', null, null), option('No', null, null)]).shown).toEqual([
      { label: 'Yes', share: null, leading: false },
      { label: 'No', share: null, leading: false },
    ])
    expect(pollShareOptions([option('Yes', 0, 0), option('No', 0, 0)]).shown[0]!.share).toBeNull()
  })
})
