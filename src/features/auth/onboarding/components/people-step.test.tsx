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
  it('shows each person with the accuracy in context, the whole row following', () => {
    renderWithIntl(
      <PeopleStep
        people={{ ok: true, data: [{ ...MARIA, resolvedTheses: 20 }] }}
        identity="REAL"
        onward={null}
        next={NEXT}
      />,
    )
    const row = within(screen.getByRole('listitem')).getByRole('button', { name: 'Follow @maria' })
    expect(row).toHaveTextContent('María Pérez')
    expect(row).toHaveAccessibleDescription(/72% accuracy · 20 theses/)
    expect(within(row).getByText('72%')).toHaveAttribute('data-tier', 'high')
  })

  it('shows the handle when there is no name, and no accuracy when there is none', () => {
    renderWithIntl(
      <PeopleStep
        people={{ ok: true, data: [{ ...MARIA, displayName: null, accuracyRate: null }] }}
        identity="REAL"
        onward={null}
        next={NEXT}
      />,
    )
    expect(screen.getByText('@maria')).toBeInTheDocument()
    expect(screen.queryByText(/accuracy/)).toBeNull()
  })

  it('finishes or skips with a form that keeps where it ends', () => {
    renderWithIntl(
      <PeopleStep people={{ ok: true, data: [MARIA] }} identity="REAL" onward={null} next={NEXT} />,
    )
    const finish = screen.getByRole('button', { name: 'Finish' })
    const skip = screen.getByRole('button', { name: 'Skip for now' })
    expect(finish.closest('form')).toBe(skip.closest('form'))
    expect(new FormData(finish.closest('form')!).get('next')).toBe(NEXT)
  })

  it('shows an empty state and still finishes', () => {
    renderWithIntl(<PeopleStep people={{ ok: false }} identity="REAL" onward={null} next={NEXT} />)
    expect(screen.getByText(/We couldn’t load the people/)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Finish' })).toBeInTheDocument()
  })
})
