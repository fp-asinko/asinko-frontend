import { act, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { renderWithIntl } from '@/test/render-with-intl'
import type { EditableProfile } from '../communities.types'
import { writeChecklistHidden } from '../lib/checklist-cookie'
import { profileSteps } from '../lib/profile-steps'
import { EditProfileProvider } from './edit-profile-button'
import { ProfileChecklist } from './profile-checklist'

vi.mock('@/i18n/navigation', () => import('@/test/navigation-mock'))
vi.mock('../actions/update-profile.action', () => ({ updateProfile: vi.fn() }))
const { openOnboarding } = vi.hoisted(() => ({ openOnboarding: vi.fn() }))
vi.mock('@/components/organisms/auth-gate', async (original) => {
  const actual = await original<typeof import('@/components/organisms/auth-gate')>()
  return { ...actual, useAuthGate: () => ({ ...actual.useAuthGate(), openOnboarding }) }
})

const PROFILE: EditableProfile = {
  username: 'demo',
  displayName: null,
  headline: null,
  countryCode: null,
  city: null,
  bio: null,
  avatarUrl: null,
  bannerUrl: null,
  isPublic: true,
  links: [],
  openTo: [],
}
// Groups and people done, so the profile's own steps come first, as before (specs/onboarding D-06).
const STEP_PROFILE: Parameters<typeof profileSteps>[0] = {
  ...PROFILE,
  links: [],
  followingCount: 1,
}

function renderChecklist(
  profile: Partial<typeof STEP_PROFILE> = {},
  featured = 0,
  groupCount: number | null = 3,
  questionsPending = false,
  quiz: Parameters<typeof profileSteps>[4] = null,
) {
  return renderWithIntl(
    <EditProfileProvider profile={PROFILE}>
      <ProfileChecklist
        steps={profileSteps(
          { ...STEP_PROFILE, ...profile },
          featured,
          groupCount,
          questionsPending,
          quiz,
        )}
        postsPath="/user/demo"
        groupCount={groupCount ?? 0}
      />
    </EditProfileProvider>,
  )
}

afterEach(() => {
  document.cookie = 'asinko-profile-checklist=; max-age=0; path=/'
})

describe('ProfileChecklist (specs/profile-showcase PS-01 to PS-03, PS-13)', () => {
  it('says how far it is, only for you, and offers the next two steps', () => {
    renderChecklist({ avatarUrl: '/a.webp' })
    const section = screen.getByRole('region', { name: 'Complete your profile' })
    expect(within(section).getByText('Only you see this')).toBeInTheDocument()
    expect(within(section).getByRole('progressbar', { name: 'Profile completed' })).toHaveAttribute(
      'aria-valuetext',
      '3 of 10',
    )
    expect(
      within(section)
        .getAllByRole('heading', { level: 3 })
        .map((h) => h.textContent),
    ).toEqual(['Add a headline', 'Tell your story'])
    expect(within(section).getByRole('button', { name: 'Add headline' })).toHaveAttribute(
      'aria-haspopup',
      'dialog',
    )
    expect(
      within(section).getByRole('button', { name: 'Hide "Complete your profile"' }),
    ).toBeVisible()
  })

  it('offers groups and people first, each opening the onboarding in the modal (specs/onboarding OB-13 rev. 2, OB-14)', async () => {
    renderChecklist({ followingCount: 0 }, 0, 1)
    expect(screen.getAllByRole('heading', { level: 3 }).map((h) => h.textContent)).toEqual([
      'Join groups',
      'Follow someone',
    ])
    await userEvent.click(screen.getByRole('button', { name: 'Join groups (1 of 3)' }))
    expect(openOnboarding).toHaveBeenLastCalledWith('groups')
    await userEvent.click(screen.getByRole('button', { name: 'Find people' }))
    expect(openOnboarding).toHaveBeenLastCalledWith('people')
  })

  it('offers Answer 3 questions first without saved answers, opening the questions (specs/onboarding OB3-19)', async () => {
    renderChecklist({ followingCount: 0 }, 0, 1, true)
    expect(screen.getAllByRole('heading', { level: 3 })[0]).toHaveTextContent('Answer 3 questions')
    await userEvent.click(screen.getByRole('button', { name: 'Answer the questions' }))
    expect(openOnboarding).toHaveBeenLastCalledWith('questions')
  })

  it('leads to your posts to feature one, the last step', () => {
    renderChecklist({
      avatarUrl: '/a.webp',
      headline: 'Macro',
      bio: 'Rates.',
      city: 'La Plata',
      links: [{ url: 'https://x.com/a', host: 'x.com', site: 'x' }],
      openTo: ['AMAS'],
      bannerUrl: '/b.webp',
    })
    expect(screen.getByRole('link', { name: 'Go to your posts' })).toHaveAttribute(
      'href',
      '/user/demo',
    )
  })

  it('is not there with everything done', () => {
    renderChecklist(
      {
        avatarUrl: '/a.webp',
        headline: 'Macro',
        bio: 'Rates.',
        city: 'La Plata',
        links: [{ url: 'https://x.com/a', host: 'x.com', site: 'x' }],
        openTo: ['AMAS'],
        bannerUrl: '/b.webp',
      },
      1,
    )
    expect(screen.queryByRole('region')).toBeNull()
  })

  it('hides in this browser, leaving Undo in its place with the focus; Undo brings it back', async () => {
    renderChecklist()
    await userEvent.click(screen.getByRole('button', { name: 'Hide "Complete your profile"' }))
    expect(screen.queryByRole('region', { name: 'Complete your profile' })).toBeNull()
    expect(document.cookie).toContain('asinko-profile-checklist=hidden')
    const undo = screen.getByRole('button', {
      name: 'Undo',
      description: 'You hid "Complete your profile".',
    })
    expect(undo).toHaveFocus()

    await userEvent.click(undo)
    expect(screen.getByRole('region', { name: 'Complete your profile' })).toBeInTheDocument()
    expect(document.cookie).not.toContain('asinko-profile-checklist=hidden')
    expect(screen.getByRole('button', { name: 'Hide "Complete your profile"' })).toHaveFocus()
  })

  it('comes back when "Edit profile" shows it again, without a reload (PS-14)', async () => {
    renderChecklist()
    await userEvent.click(screen.getByRole('button', { name: 'Hide "Complete your profile"' }))
    act(() => writeChecklistHidden(false))
    expect(screen.getByRole('region', { name: 'Complete your profile' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Undo' })).toBeNull()
  })

  it('links the quiz step to its page, saying where you left it (specs/investor-quiz QZ-15)', () => {
    renderChecklist({}, 0, 3, false, { answered: 0, total: 12, finished: false })
    expect(screen.getByRole('heading', { name: 'Take the investor quiz' })).toBeInTheDocument()
    expect(
      screen.getByText('12 questions to find out which great investor you’re most like.'),
    ).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Take the quiz' })).toHaveAttribute('href', '/quiz')
  })

  it('offers to continue a started quiz', () => {
    renderChecklist({}, 0, 3, false, { answered: 4, total: 12, finished: false })
    expect(screen.getByRole('link', { name: 'Continue the quiz' })).toBeInTheDocument()
  })
})
