import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { AuthGateProvider } from '@/components/organisms/auth-gate'
import { JoinedProvider } from '@/components/organisms/join'
import { renderWithIntl } from '@/test/render-with-intl'
import type { ProfileDetails } from '../communities.types'
import { communityPage } from '../communities.fixture'
import { CommunityDetails } from './community-details'
import { ProfileHeader } from './community-top'
import { profileDetails } from '../profile.fixture'

vi.mock('@/i18n/navigation', () => import('@/test/navigation-mock'))
const actions = vi.hoisted(() => ({ joinCommunity: vi.fn(), leaveCommunity: vi.fn() }))
vi.mock('@/lib/communities/join-community.action', () => ({ joinCommunity: actions.joinCommunity }))
vi.mock('@/lib/communities/leave-community.action', () => ({
  leaveCommunity: actions.leaveCommunity,
}))
vi.mock('@/lib/communities/set-favorite.action', () => ({ setFavorite: vi.fn() }))

const channel = communityPage({
  slug: 'federico',
  handle: '@federico',
  kind: 'user',
  description: null,
  rules: 'Data first.',
})

const profile = (overrides: Partial<ProfileDetails> = {}): ProfileDetails =>
  profileDetails({
    username: 'federico',
    displayName: 'Federico Piva',
    bio: 'Macro + crypto.',
    followerCount: 3200,
    accuracyRate: 0.68,
    currentStreak: 2,
    ...overrides,
  })

function renderHeader(details: ProfileDetails, membership: 'MEMBER' | null = null) {
  renderWithIntl(
    <AuthGateProvider signedIn>
      <JoinedProvider>
        <ProfileHeader page={{ ...channel, viewerMembership: membership }} profile={details} />
      </JoinedProvider>
    </AuthGateProvider>,
  )
}

// The asset's market data is asked on the server (AssetDetails, async): not here.
vi.mock('../lib/asset-api', () => ({ getAssetSummary: vi.fn() }))

describe('Profile header (specs/community-pages CP-11, CP-12)', () => {
  it('offers Message on the profile of someone you follow, never on your own (specs/direct-messages DM-26)', () => {
    renderHeader(profile(), 'MEMBER')
    expect(screen.getByRole('button', { name: 'Message @federico' })).toBeInTheDocument()
  })

  it('has no Message on your own profile', () => {
    renderHeader(profile({ isSelf: true }), 'MEMBER')
    expect(screen.queryByRole('button', { name: 'Message @federico' })).not.toBeInTheDocument()
  })

  it('titles with the display name and @username below, without tier nor rating (after the MVP)', () => {
    renderHeader(profile())
    expect(screen.getByRole('heading', { level: 1, name: 'Federico Piva' })).toBeInTheDocument()
    expect(screen.getByText('@federico')).toBeInTheDocument()
    expect(screen.queryByText('Creator')).toBeNull()
    expect(screen.queryByText(/^Rating/)).toBeNull()
    expect(screen.getByText('Macro + crypto.')).toBeInTheDocument()
  })

  it('titles with @username when there is no display name (the backend today)', () => {
    renderHeader(profile({ displayName: null }))
    expect(screen.getByRole('heading', { level: 1, name: '@federico' })).toBeInTheDocument()
  })

  it('shows followers under the name, each number with its word (specs/profile-aside PA-02)', () => {
    renderHeader(profile())
    const stats = screen.getByText('3,200').closest('p')!
    expect(stats).toHaveTextContent('3,200 followers')
    expect(stats).not.toHaveTextContent('accuracy')
  })

  it('names a verified or institutional badge for screen readers', () => {
    renderHeader(profile({ badge: 'institutional' }))
    expect(screen.getByText('Institutional')).toBeInTheDocument()
  })

  it("ends a founder's name with the dot, as the logo, before the badge (specs/founder-badge FB-03)", () => {
    renderHeader(profile({ badge: 'verified', founder: true }))
    const name = 'This member was part of the founding cohort'
    // The heading keeps the name alone; the dot is named with its sentence.
    const heading = screen.getByRole('heading', { level: 1, name: 'Federico Piva' })
    const dot = within(heading).getByRole('button', { name })
    expect(dot.compareDocumentPosition(screen.getByText('Verified'))).toBe(
      Node.DOCUMENT_POSITION_FOLLOWING,
    )
  })

  it('shows no dot on anyone else (FB-04)', () => {
    renderHeader(profile())
    expect(screen.queryByRole('button', { name: /founding cohort/ })).toBeNull()
  })

  it('shares the profile from the actions, in the share window (PA-04, specs/share-menu SM-09)', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined)
    Object.assign(navigator, { clipboard: { writeText } })
    renderHeader(profile())
    await userEvent.click(screen.getByRole('button', { name: 'Share profile' }))
    const dialog = await screen.findByRole('dialog', { name: 'Share profile' }, { timeout: 8000 })
    await userEvent.click(within(dialog).getByRole('button', { name: 'Copy link' }))
    expect(writeText).toHaveBeenCalledWith(expect.stringMatching(/\/en\/user\/federico$/))
  })

  it('offers "Ask" as coming soon', async () => {
    renderHeader(profile())
    const ask = screen.getByRole('button', { name: 'Ask Federico Piva' })
    expect(ask).toHaveAttribute('aria-disabled', 'true')
  })

  it('follows instead of joining, as a check, and asks before unfollowing (specs/header-actions HA-01b)', async () => {
    renderHeader(profile(), 'MEMBER')
    await userEvent.click(screen.getByRole('button', { name: /^Following/ }))
    expect(await screen.findByRole('dialog', { name: 'Unfollow @federico?' })).toBeInTheDocument()
  })

  it('offers to follow a person not followed yet', () => {
    renderHeader(profile())
    expect(screen.getByRole('button', { name: 'Follow @federico' })).toBeInTheDocument()
  })

  it('has no follow actions on your own profile, but Edit profile (specs/profile-edit PE-01)', () => {
    renderHeader(profile({ isSelf: true }))
    expect(screen.queryByRole('button', { name: /Follow/ })).toBeNull()
    expect(screen.getByRole('button', { name: 'Edit profile' })).toBeInTheDocument()
  })

  it("has no Edit profile on someone else's profile", () => {
    renderHeader(profile())
    expect(screen.queryByRole('button', { name: 'Edit profile' })).toBeNull()
  })

  it('shows their own banner and photo, and their presentation (specs/profile-presentation PP-01, PP-02)', () => {
    renderHeader(
      profile({
        headline: 'Macro | Rates',
        bannerUrl: '/mocks/banner-demo.svg',
        avatarUrl: '/mocks/avatar-demo.svg',
      }),
    )
    expect(screen.getByTestId('identity-banner').querySelector('img')).toHaveAttribute(
      'src',
      expect.stringContaining('banner-demo'),
    )
    expect(screen.getByText('Macro | Rates')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Add links' })).toBeNull()
  })

  it('offers what your own profile is missing (PP-04)', () => {
    renderHeader(profile({ isSelf: true }))
    expect(screen.getByRole('button', { name: 'Add a headline' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Add links' })).toBeInTheDocument()
  })

  it("titles the rules with the person's name", () => {
    renderWithIntl(<CommunityDetails page={channel} profile={profile()} />)
    expect(screen.getByRole('button', { name: 'Rules of Federico Piva' })).toBeInTheDocument()
  })
})
