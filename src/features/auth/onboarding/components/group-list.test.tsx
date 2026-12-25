import { screen, within } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { renderWithIntl } from '@/test/render-with-intl'
import { GroupList } from './group-list'

vi.mock('@/lib/communities/join-community.action', () => ({ joinCommunity: vi.fn() }))
vi.mock('@/lib/communities/leave-community.action', () => ({ leaveCommunity: vi.fn() }))

const group = (slug: string, match: boolean) => ({
  handle: `#${slug}`,
  slug,
  path: `/hub/${slug}`,
  name: slug,
  description: null,
  memberCount: 3,
  avatarUrl: null,
  colorKey: slug,
  match,
  topics: [],
  topPost: null,
})

describe('GroupList (specs/onboarding OB3-10)', () => {
  it('parts the groups into For you, by the answers, and More groups', () => {
    renderWithIntl(
      <GroupList groups={{ ok: true, data: [group('defi', false), group('macro', true)] }} />,
    )
    const forYou = screen.getByRole('region', { name: 'For you' })
    expect(forYou).toHaveTextContent('Because of your answers')
    expect(within(forYou).getByRole('button', { name: 'Join #macro' })).toBeInTheDocument()
    const more = screen.getByRole('region', { name: 'More groups' })
    expect(within(more).getByRole('button', { name: 'Join #defi' })).toBeInTheDocument()
  })

  it('shows the rest without a title when none is for you', () => {
    renderWithIntl(<GroupList groups={{ ok: true, data: [group('defi', false)] }} />)
    expect(screen.queryByRole('heading')).toBeNull()
    expect(screen.getByRole('button', { name: 'Join #defi' })).toBeInTheDocument()
  })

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
