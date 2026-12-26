import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { JoinedProvider } from '@/components/organisms/join'
import { renderWithIntl } from '@/test/render-with-intl'
import type { GroupSuggestion, OnboardingStep, PersonSuggestion } from '../onboarding.types'
import { MembershipRow } from './membership-row'
import { OnboardingAside, type QuizProgress } from './onboarding-aside'

vi.mock('@/lib/communities/join-community.action', () => ({
  joinCommunity: vi.fn().mockResolvedValue({ ok: true, data: null }),
}))
vi.mock('@/lib/communities/leave-community.action', () => ({
  leaveCommunity: vi.fn().mockResolvedValue({ ok: true, data: null }),
}))

const post = (id: string, title: string, createdAt: string) => ({
  id,
  title,
  communityHandle: null,
  authorHandle: null,
  createdAt,
  type: 'POST' as const,
  score: null,
  commentCount: null,
})

const group = (slug: string, memberCount: number, topPost = post(slug, `In ${slug}`, '')) =>
  ({
    handle: `#${slug}`,
    slug,
    path: `/hub/${slug}`,
    name: slug,
    description: null,
    memberCount,
    avatarUrl: null,
    colorKey: slug,
    match: false,
    topics: [{ slug, name: slug.toUpperCase() }],
    topPost,
  }) satisfies GroupSuggestion

const GROUPS = [
  group('macro', 1200, post('a', 'Old post', '2026-12-01T00:00:00Z')),
  group('defi', 34, post('b', 'New post', '2026-12-20T00:00:00Z')),
]
const PEOPLE: PersonSuggestion[] = [
  {
    id: '6f1c1c43-7a2b-4d36-9a3c-0a0b6f2a1b11',
    username: 'ana',
    handle: '@ana',
    path: '/user/ana',
    displayName: null,
    headline: null,
    avatarUrl: null,
    accuracyRate: null,
    channelSlug: 'u-ana',
    identity: 'ALIAS',
    verified: false,
    resolvedTheses: 0,
    communities: [],
    latestPost: post('c', 'Ana’s last', '2026-12-22T00:00:00Z'),
  },
]

function renderAside(
  step: OnboardingStep,
  quiz: QuizProgress = { answered: 0, total: 3, revealed: false },
) {
  renderWithIntl(
    <JoinedProvider>
      <ul>
        {['macro', 'defi', 'u-ana'].map((slug) => (
          <MembershipRow key={slug} slug={slug} handle={slug} kind="join" avatar={null}>
            {slug}
          </MembershipRow>
        ))}
      </ul>
      <OnboardingAside step={step} groups={GROUPS} people={PEOPLE} quiz={quiz} />
    </JoinedProvider>,
  )
  return screen.getByRole('complementary', { name: 'Your preview' })
}
const join = (slug: string) => userEvent.click(screen.getByRole('button', { name: `Join ${slug}` }))

describe('OnboardingAside (specs/onboarding OB3-17, OB3-18, R3-12)', () => {
  it('says what the questions lead to, and how many you answered', () => {
    const aside = renderAside('questions', { answered: 2, total: 3, revealed: false })
    expect(aside).toHaveTextContent('Three questions, one hint.')
    expect(aside).toHaveTextContent('You answered 2 of 3')
    expect(within(aside).queryByText('Your feed, a preview')).toBeNull()
  })

  it('after the questions, says there is a resemblance, never with whom', () => {
    const aside = renderAside('questions', { answered: 3, total: 3, revealed: true })
    expect(aside).toHaveTextContent('There’s a resemblance.')
    expect(aside).toHaveTextContent('Soon you’ll be able to find out who.')
    expect(aside).not.toHaveTextContent('You answered')
  })

  it('invites to join before any group, with three empty cards', () => {
    const aside = renderAside('groups')
    expect(aside).toHaveTextContent(/They come from the groups you join/)
    expect(aside).toHaveTextContent('Join a group and you’ll see what’s posted here.')
    expect(aside.querySelectorAll('[data-slot="skeleton"]')).toHaveLength(9)
    expect(within(aside).queryByText(/add up to/)).toBeNull()
  })

  it('shows your interests, the joined groups’ posts newest first, and their reach', async () => {
    const aside = renderAside('groups')
    await join('macro')
    await join('defi')
    expect(within(aside).getByRole('heading', { name: 'Your interests' })).toBeInTheDocument()
    expect(aside).toHaveTextContent('MACRODEFI')
    const posts = within(aside)
      .getAllByRole('listitem')
      .filter((item) => item.textContent?.includes('post'))
    expect(posts.map((item) => item.textContent)).toEqual([
      expect.stringContaining('New post'),
      expect.stringContaining('Old post'),
    ])
    expect(aside).toHaveTextContent('Your groups add up to 1,234 people')
  })

  it('previews what the people you follow posted, inviting to before', async () => {
    const aside = renderAside('people')
    expect(aside).toHaveTextContent('Follow someone and you’ll see what they post here.')
    await join('u-ana')
    expect(aside).toHaveTextContent('Ana’s last')
    expect(within(aside).queryByText(/add up to/)).toBeNull()
  })
})
