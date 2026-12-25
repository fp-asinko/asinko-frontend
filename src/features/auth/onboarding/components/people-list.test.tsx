import { screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { renderWithIntl } from '@/test/render-with-intl'
import { PeopleList } from './people-list'

vi.mock('@/lib/communities/join-community.action', () => ({ joinCommunity: vi.fn() }))
vi.mock('@/lib/communities/leave-community.action', () => ({ leaveCommunity: vi.fn() }))

const person = (username: string, identity: 'REAL' | 'ALIAS') => ({
  id: `6f1c1c43-7a2b-4d36-9a3c-0a0b6f2a1b1${username.length}`,
  username,
  handle: `@${username}`,
  path: `/user/${username}`,
  displayName: null,
  headline: null,
  avatarUrl: null,
  accuracyRate: null,
  channelSlug: username,
  identity,
  verified: false,
  resolvedTheses: 0,
  communities: [],
  latestPost: null,
})

describe('PeopleList', () => {
  it('puts first those who show as you do (OB3-14)', () => {
    const people = { ok: true as const, data: [person('ana', 'ALIAS'), person('maria', 'REAL')] }
    const { rerender } = renderWithIntl(<PeopleList people={people} identity="REAL" />)
    const names = () => screen.getAllByRole('button').map((row) => row.getAttribute('aria-label'))
    expect(names()).toEqual(['Follow @maria', 'Follow @ana'])
    rerender(<PeopleList people={people} identity="ALIAS" />)
    expect(names()).toEqual(['Follow @ana', 'Follow @maria'])
  })

  it('lists the people', () => {
    renderWithIntl(
      <PeopleList
        people={{
          ok: true,
          data: [
            {
              id: '6f1c1c43-7a2b-4d36-9a3c-0a0b6f2a1b11',
              username: 'maria',
              handle: '@maria',
              path: '/user/maria',
              displayName: null,
              headline: null,
              avatarUrl: null,
              accuracyRate: null,
              channelSlug: 'maria',
              identity: 'REAL',
              verified: false,
              resolvedTheses: 0,
              communities: [],
              latestPost: null,
            },
          ],
        }}
      />,
    )
    expect(screen.getByRole('listitem')).toHaveTextContent('@maria')
  })

  it('says when there is no one to suggest, and when it failed', () => {
    const { rerender } = renderWithIntl(<PeopleList people={{ ok: true, data: [] }} />)
    expect(screen.getByText(/No one to suggest/)).toBeInTheDocument()
    rerender(<PeopleList people={{ ok: false }} />)
    expect(screen.getByText(/couldn’t load the people/)).toBeInTheDocument()
  })
})
