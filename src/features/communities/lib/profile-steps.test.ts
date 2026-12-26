// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { profileSteps } from './profile-steps'

type StepProfile = Parameters<typeof profileSteps>[0]

const EMPTY: StepProfile = {
  avatarUrl: null,
  headline: null,
  bio: null,
  city: null,
  countryCode: null,
  links: [],
  openTo: [],
  bannerUrl: null,
  followingCount: 0,
}

describe('profileSteps (specs/profile-showcase PS-02)', () => {
  it('lists the ten steps in their order, none done on an empty profile', () => {
    const steps = profileSteps(EMPTY, 0, 0)
    expect(steps.map((step) => step.id)).toEqual([
      'groups',
      'people',
      'avatar',
      'headline',
      'bio',
      'location',
      'links',
      'openTo',
      'banner',
      'featured',
    ])
    expect(steps.every((step) => !step.done)).toBe(true)
    // Featuring is done from "⋯", not from "Edit profile".
    expect(steps.at(-1)!.field).toBeNull()
  })

  it('marks each part that is there; the location with a city or a country', () => {
    const done = (profile: Partial<StepProfile>, featured = 0) =>
      profileSteps({ ...EMPTY, ...profile }, featured, 0)
        .filter((step) => step.done)
        .map((step) => step.id)
    expect(done({ countryCode: 'AR' })).toEqual(['location'])
    expect(done({ city: 'La Plata' })).toEqual(['location'])
    expect(
      done(
        {
          avatarUrl: '/a.webp',
          headline: 'Macro',
          bio: 'Rates.',
          links: [{ url: 'https://x.com/a', host: 'x.com', site: 'x' }],
          openTo: ['AMAS'],
          bannerUrl: '/b.webp',
        },
        1,
      ),
    ).toEqual(['avatar', 'headline', 'bio', 'links', 'openTo', 'banner', 'featured'])
  })

  it('offers Answer 3 questions first only while there are no saved answers (specs/onboarding OB3-19)', () => {
    const [first, ...rest] = profileSteps(EMPTY, 0, 0, true)
    expect(first).toEqual({ id: 'questions', done: false, field: null, onboarding: 'questions' })
    expect(rest).toHaveLength(10)
    expect(profileSteps(EMPTY, 0, 0).map((step) => step.id)).not.toContain('questions')
  })

  it('counts the groups and the people from the data (specs/onboarding D-06, OB-14)', () => {
    const state = (groups: number | null, followingCount = 0) =>
      profileSteps({ ...EMPTY, followingCount }, 0, groups)
        .slice(0, 2)
        .map((step) => [step.id, step.done, step.onboarding])
    expect(state(2)).toEqual([
      ['groups', false, 'groups'],
      ['people', false, 'people'],
    ])
    expect(state(3, 1)).toEqual([
      ['groups', true, 'groups'],
      ['people', true, 'people'],
    ])
    // Could not be counted: nothing is offered that could not be checked.
    expect(state(null)[0]).toEqual(['groups', true, 'groups'])
  })

  it('offers the quiz after people while it is on and not finished (specs/investor-quiz QZ-15)', () => {
    const ids = (quiz: Parameters<typeof profileSteps>[4]) =>
      profileSteps(EMPTY, 0, 0, false, quiz).map((step) => step.id)
    expect(ids({ answered: 0, total: 12, finished: false }).slice(0, 3)).toEqual([
      'groups',
      'people',
      'quiz',
    ])
    expect(ids({ answered: 12, total: 12, finished: true })).not.toContain('quiz')
    // QZ-16: off, as before.
    expect(ids(null)).not.toContain('quiz')
  })

  it('puts a started quiz first: "Continue later" leads to the profile (QZ-15)', () => {
    const steps = profileSteps(EMPTY, 0, 0, true, { answered: 5, total: 12, finished: false })
    expect(steps.map((step) => step.id).slice(0, 2)).toEqual(['quiz', 'questions'])
    expect(steps[0]).toEqual({
      id: 'quiz',
      done: false,
      field: null,
      quiz: { total: 12, answered: 5 },
    })
    expect(steps.filter((step) => step.id === 'quiz')).toHaveLength(1)
  })
})
