import { screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { renderWithIntl } from '@/test/render-with-intl'
import type { FeedTeaser } from '../onboarding.types'
import { FeedTeaserCard } from './feed-teaser-card'

const NOW = new Date('2026-12-25T12:00:00Z')
const BASE = {
  id: 'p1',
  title: 'The Fed holds',
  communityHandle: '#macro',
  authorHandle: '@ana',
  createdAt: '2026-12-24T12:00:00Z',
}

function renderCard(teaser: FeedTeaser) {
  renderWithIntl(
    <ul>
      <FeedTeaserCard teaser={teaser} now={NOW} />
    </ul>,
  )
  return screen.getByRole('listitem')
}

describe('FeedTeaserCard (specs/onboarding OB3-17)', () => {
  it('shows a post with its group, author, title, votes and comments, and is not a link', () => {
    const card = renderCard({ ...BASE, type: 'POST', score: 12, commentCount: 1 })
    expect(card).toHaveTextContent('#macro· @ana')
    expect(card).toHaveTextContent('The Fed holds')
    expect(card).toHaveTextContent('Post12 votes · 1 comment')
    expect(screen.queryByRole('link')).toBeNull()
  })

  it('shows a thesis with its conviction and when it ends', () => {
    const card = renderCard({
      ...BASE,
      type: 'THESIS',
      conviction: 3,
      deadline: '2027-01-24T12:00:00Z',
    })
    expect(card).toHaveTextContent('ThesisHigh conviction · Ends in 30 days')
  })

  it('shows a poll with its votes, and only the type without a title', () => {
    const card = renderCard({
      ...BASE,
      title: null,
      communityHandle: null,
      type: 'POLL',
      voteCount: 40,
    })
    expect(card).toHaveTextContent(/^@anaPoll40 votes$/)
  })

  it('leaves out the figures it does not have', () => {
    const card = renderCard({ ...BASE, type: 'POST', score: null, commentCount: null })
    expect(card).toHaveTextContent(/Post$/)
  })
})
