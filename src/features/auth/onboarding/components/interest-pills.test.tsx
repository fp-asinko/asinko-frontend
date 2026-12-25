import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { JoinedProvider } from '@/components/organisms/join'
import { renderWithIntl } from '@/test/render-with-intl'
import { InterestPills, InterestsLine } from './interest-pills'
import { MembershipRow } from './membership-row'

vi.mock('@/lib/communities/join-community.action', () => ({
  joinCommunity: vi.fn().mockResolvedValue({ ok: true, data: null }),
}))
vi.mock('@/lib/communities/leave-community.action', () => ({
  leaveCommunity: vi.fn().mockResolvedValue({ ok: true, data: null }),
}))

const GROUPS = [
  {
    slug: 'macro',
    topics: [
      { slug: 'macro', name: 'Macro' },
      { slug: 'rates', name: 'Rates' },
    ],
  },
  { slug: 'defi', topics: [{ slug: 'crypto', name: 'Crypto' }] },
]

describe('InterestPills and InterestsLine (specs/onboarding OB3-12, R3-Q7)', () => {
  it('lists the topics', () => {
    renderWithIntl(<InterestPills topics={GROUPS[0]!.topics} tone="dark" />)
    expect(screen.getAllByRole('listitem').map((item) => item.textContent)).toEqual([
      'Macro',
      'Rates',
    ])
  })

  it('shows on a phone, once a group is joined, the topics of what you joined', async () => {
    renderWithIntl(
      <JoinedProvider>
        <ul>
          <MembershipRow slug="defi" handle="#defi" kind="join" avatar={null}>
            #defi
          </MembershipRow>
          <MembershipRow slug="macro" handle="#macro" kind="join" avatar={null}>
            #macro
          </MembershipRow>
        </ul>
        <InterestsLine groups={GROUPS} />
      </JoinedProvider>,
    )
    expect(screen.queryByText('Your interests')).toBeNull()
    await userEvent.click(screen.getByRole('button', { name: 'Join #defi' }))
    await userEvent.click(screen.getByRole('button', { name: 'Join #macro' }))
    expect(screen.getByText('Your interests')).toBeInTheDocument()
    const pills = screen.getAllByRole('listitem').filter((item) => !item.querySelector('button'))
    expect(pills.map((item) => item.textContent)).toEqual(['Crypto', 'Macro', 'Rates'])
  })
})
