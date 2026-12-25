import { screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { renderWithIntl } from '@/test/render-with-intl'
import { PersonRow } from './person-row'

vi.mock('@/lib/communities/join-community.action', () => ({ joinCommunity: vi.fn() }))
vi.mock('@/lib/communities/leave-community.action', () => ({ leaveCommunity: vi.fn() }))

const PERSON = {
  id: '6f1c1c43-7a2b-4d36-9a3c-0a0b6f2a1b11',
  username: 'ana',
  handle: '@ana',
  path: '/user/ana',
  displayName: null,
  headline: null,
  avatarUrl: null,
  accuracyRate: 0.41,
  channelSlug: 'ana',
  identity: 'REAL' as const,
  verified: false,
  resolvedTheses: 0,
  communities: [],
  latestPost: null,
}

describe('PersonRow (specs/onboarding OB-09)', () => {
  it('shows the handle, the accuracy in its tier and in words, and Follow', () => {
    renderWithIntl(
      <ul>
        <PersonRow person={PERSON} />
      </ul>,
    )
    expect(screen.getByText('@ana')).toBeInTheDocument()
    expect(screen.getByText('41% accuracy')).toBeInTheDocument()
    expect(screen.getByText('41%').closest('[data-tier]')).toHaveAttribute('data-tier', 'low')
    expect(screen.getByRole('button', { name: 'Follow @ana' })).toBeInTheDocument()
  })
})
