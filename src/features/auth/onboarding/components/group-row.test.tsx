import { screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { renderWithIntl } from '@/test/render-with-intl'
import { GroupRow } from './group-row'

vi.mock('@/lib/communities/join-community.action', () => ({ joinCommunity: vi.fn() }))
vi.mock('@/lib/communities/leave-community.action', () => ({ leaveCommunity: vi.fn() }))

const GROUP = {
  handle: '#macro',
  slug: 'macro',
  path: '/hub/macro',
  name: 'Macro',
  description: null,
  memberCount: 1,
  avatarUrl: null,
  colorKey: 'macro',
  match: false,
  topics: [],
  topPost: null,
}

describe('GroupRow (specs/onboarding OB3-11)', () => {
  it('is one button with the handle, members and topics, and is not a link', () => {
    renderWithIntl(
      <ul>
        <GroupRow
          group={{
            ...GROUP,
            description: 'Rates and the Fed',
            topics: [
              { slug: 'macro', name: 'Macro' },
              { slug: 'rates', name: 'Rates' },
            ],
          }}
        />
      </ul>,
    )
    const row = screen.getByRole('button', { name: 'Join #macro' })
    expect(row).toHaveAccessibleDescription('#macro Rates and the Fed 1 member · Macro · Rates')
    expect(screen.queryByRole('link')).toBeNull()
  })
})
