import { screen, within } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { renderWithIntl } from '@/test/render-with-intl'
import type { PersonSuggestion } from '../onboarding.types'
import { PeopleStep } from './people-step'

vi.mock('../actions/complete-onboarding.action', () => ({ completeOnboarding: vi.fn() }))
vi.mock('@/lib/communities/join-community.action', () => ({ joinCommunity: vi.fn() }))
vi.mock('@/lib/communities/leave-community.action', () => ({ leaveCommunity: vi.fn() }))

const NEXT = '/en/user/ana'
const MARIA: PersonSuggestion = {
  id: '6f1c1c43-7a2b-4d36-9a3c-0a0b6f2a1b11',
  username: 'maria',
  handle: '@maria',
  path: '/user/maria',
  displayName: 'María Pérez',
  headline: 'Macro and rates',
  avatarUrl: null,
  accuracyRate: 0.72,
  channelSlug: 'maria',
  identity: 'REAL',
  verified: false,
  resolvedTheses: 0,
  communities: [],
  latestPost: null,
}

describe('PeopleStep', () => {
  it('shows each person with the accuracy in words and Follow', () => {
    renderWithIntl(<PeopleStep people={{ ok: true, data: [MARIA] }} next={NEXT} />)
    const row = screen.getByRole('listitem')
    expect(within(row).getByText('María Pérez')).toBeInTheDocument()
    expect(within(row).getByText('@maria')).toBeInTheDocument()
    expect(within(row).getByText('Macro and rates')).toBeInTheDocument()
    expect(within(row).getByText('72% accuracy')).toBeInTheDocument()
    expect(within(row).getByText('72%').closest('[data-tier]')).toHaveAttribute('data-tier', 'high')
    expect(within(row).getByRole('button', { name: 'Follow @maria' })).toBeInTheDocument()
  })

  it('shows the handle when there is no name, and no accuracy when there is none', () => {
    renderWithIntl(
      <PeopleStep
        people={{ ok: true, data: [{ ...MARIA, displayName: null, accuracyRate: null }] }}
        next={NEXT}
      />,
    )
    expect(screen.getByText('@maria')).toBeInTheDocument()
    expect(screen.queryByText(/accuracy/)).toBeNull()
  })

  it('finishes or skips with a form that keeps where it ends', () => {
    renderWithIntl(<PeopleStep people={{ ok: true, data: [MARIA] }} next={NEXT} />)
    const finish = screen.getByRole('button', { name: 'Finish' })
    const skip = screen.getByRole('button', { name: 'Skip' })
    expect(finish.closest('form')).toBe(skip.closest('form'))
    expect(new FormData(finish.closest('form')!).get('next')).toBe(NEXT)
  })

  it('shows an empty state and still finishes', () => {
    renderWithIntl(<PeopleStep people={{ ok: false }} next={NEXT} />)
    expect(screen.getByText(/We couldn’t load the people/)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Finish' })).toBeInTheDocument()
  })
})
