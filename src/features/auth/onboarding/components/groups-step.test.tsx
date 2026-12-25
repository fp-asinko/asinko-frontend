import { screen, within } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { renderWithIntl } from '@/test/render-with-intl'
import type { GroupSuggestion } from '../onboarding.types'
import { GroupsStep } from './groups-step'

vi.mock('@/i18n/navigation', () => import('@/test/navigation-mock'))
vi.mock('../actions/complete-onboarding.action', () => ({ completeOnboarding: vi.fn() }))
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
  it('lists the groups, none joined, each row joining', () => {
    renderWithIntl(<GroupsStep groups={{ ok: true, data: [MACRO] }} onward="people" next={NEXT} />)
    const row = within(screen.getByRole('listitem')).getByRole('button', { name: 'Join #macro' })
    expect(row).toHaveAccessibleDescription(
      '#macro Rates, inflation and central banks. 1,200 members',
    )
    expect(screen.getByText('You haven’t joined any yet')).toBeInTheDocument()
  })

  it('goes on to the next step, by Continue or Skip for now', () => {
    renderWithIntl(<GroupsStep groups={{ ok: true, data: [MACRO] }} onward="people" next={NEXT} />)
    const expected = { step: 'people', next: NEXT }
    expect(query(screen.getByRole('link', { name: 'Continue' }))).toEqual(expected)
    expect(query(screen.getByRole('link', { name: 'Skip for now' }))).toEqual(expected)
  })

  it('ends with a form when it is the last step (with your name)', () => {
    renderWithIntl(<GroupsStep groups={{ ok: true, data: [MACRO] }} onward={null} next={NEXT} />)
    const finish = screen.getByRole('button', { name: 'Finish' })
    expect(new FormData(finish.closest('form')!).get('next')).toBe(NEXT)
    expect(screen.getByRole('button', { name: 'Skip for now' }).closest('form')).toBe(
      finish.closest('form'),
    )
  })

  it('shows an empty state without suggestions, and another when they fail', () => {
    const { unmount } = renderWithIntl(
      <GroupsStep groups={{ ok: true, data: [] }} onward="people" next={NEXT} />,
    )
    expect(screen.getByText(/No groups to suggest right now/)).toBeInTheDocument()
    expect(screen.queryByRole('list')).toBeNull()
    unmount()

    renderWithIntl(<GroupsStep groups={{ ok: false }} onward="people" next={NEXT} />)
    expect(screen.getByText(/We couldn’t load the groups/)).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Continue' })).toBeInTheDocument()
  })
})
