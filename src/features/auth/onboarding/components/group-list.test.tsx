import { screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { renderWithIntl } from '@/test/render-with-intl'
import { GroupList } from './group-list'

vi.mock('@/lib/communities/join-community.action', () => ({ joinCommunity: vi.fn() }))
vi.mock('@/lib/communities/leave-community.action', () => ({ leaveCommunity: vi.fn() }))

describe('GroupList', () => {
  it('lists the groups with the joined count', () => {
    renderWithIntl(
      <GroupList
        groups={{
          ok: true,
          data: [
            {
              handle: '#macro',
              slug: 'macro',
              path: '/hub/macro',
              name: 'Macro',
              description: null,
              memberCount: 3,
              avatarUrl: null,
              colorKey: 'macro',
              match: false,
              topics: [],
              topPost: null,
            },
          ],
        }}
      />,
    )
    expect(screen.getByRole('listitem')).toHaveTextContent('#macro')
    expect(screen.getByText('You haven’t joined any yet')).toBeInTheDocument()
  })

  it('says when there is nothing to suggest, and when it failed', () => {
    const { rerender } = renderWithIntl(<GroupList groups={{ ok: true, data: [] }} />)
    expect(screen.getByText(/No groups to suggest/)).toBeInTheDocument()
    rerender(<GroupList groups={{ ok: false }} />)
    expect(screen.getByText(/couldn’t load the groups/)).toBeInTheDocument()
  })
})
