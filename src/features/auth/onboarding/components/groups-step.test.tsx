import { screen, within } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { renderWithIntl } from '@/test/render-with-intl'
import type { GroupSuggestion } from '../onboarding.types'
import { GroupsStep } from './groups-step'

vi.mock('@/i18n/navigation', () => import('@/test/navigation-mock'))
vi.mock('@/lib/communities/join-community.action', () => ({ joinCommunity: vi.fn() }))
vi.mock('@/lib/communities/leave-community.action', () => ({ leaveCommunity: vi.fn() }))

const NEXT = '/en/user/ana'
const MACRO: GroupSuggestion = {
  handle: '#macro',
  slug: 'macro',
  path: '/hub/macro',
  name: 'Macro',
  description: 'Rates, inflation and central banks.',
  memberCount: 1200,
  avatarUrl: null,
  colorKey: 'macro',
  match: false,
  topics: [],
  topPost: null,
}

const query = (link: HTMLElement) =>
  Object.fromEntries(new URL(link.getAttribute('href')!, 'http://x').searchParams)

describe('GroupsStep', () => {
  it('lists the groups, none joined, with their members', () => {
    renderWithIntl(
      <GroupsStep groups={{ ok: true, data: [MACRO] }} topics={['macro']} next={NEXT} />,
    )
    const row = screen.getByRole('listitem')
    expect(within(row).getByText('#macro')).toBeInTheDocument()
    expect(within(row).getByText('Rates, inflation and central banks.')).toBeInTheDocument()
    expect(within(row).getByText('1,200 members')).toBeInTheDocument()
    expect(within(row).getByRole('button', { name: 'Join #macro' })).toBeInTheDocument()
    expect(screen.getByText('You haven’t joined any yet')).toBeInTheDocument()
  })

  it('goes on to step 3 keeping the topics, by Continue or Skip', () => {
    renderWithIntl(
      <GroupsStep groups={{ ok: true, data: [MACRO] }} topics={['macro']} next={NEXT} />,
    )
    const expected = { step: 'people', topics: 'macro', next: NEXT }
    expect(query(screen.getByRole('link', { name: 'Continue' }))).toEqual(expected)
    expect(query(screen.getByRole('link', { name: 'Skip' }))).toEqual(expected)
  })

  it('shows an empty state without suggestions, and another when they fail', () => {
    const { unmount } = renderWithIntl(
      <GroupsStep groups={{ ok: true, data: [] }} topics={[]} next={NEXT} />,
    )
    expect(screen.getByText(/No groups to suggest right now/)).toBeInTheDocument()
    expect(screen.queryByRole('list')).toBeNull()
    unmount()

    renderWithIntl(<GroupsStep groups={{ ok: false }} topics={[]} next={NEXT} />)
    expect(screen.getByText(/We couldn’t load the groups/)).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Continue' })).toBeInTheDocument()
  })
})
