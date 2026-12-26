import type { EditProfileField, ProfileDetails } from '../communities.types'

/** Groups to join before "Join groups" is done (specs/onboarding D-06). */
export const GROUPS_GOAL = 3

/** A step of "Complete your profile" (specs/profile-showcase PS-02, specs/onboarding OB-13). */
export type ProfileStep = {
  id:
    | 'questions'
    | 'groups'
    | 'people'
    | 'quiz'
    | 'avatar'
    | 'headline'
    | 'bio'
    | 'location'
    | 'links'
    | 'openTo'
    | 'banner'
    | 'featured'
  done: boolean
  /** Where "Edit profile" opens for it; none for the rest. */
  field: EditProfileField | null
  /** The onboarding's step it opens (specs/onboarding OB-13, OB3-19). */
  onboarding?: 'questions' | 'groups' | 'people'
  /** The investor quiz's step: its total and how many answered (specs/investor-quiz QZ-15). */
  quiz?: { total: number; answered: number }
}

type StepProfile = Pick<
  ProfileDetails,
  | 'avatarUrl'
  | 'headline'
  | 'bio'
  | 'city'
  | 'countryCode'
  | 'links'
  | 'openTo'
  | 'bannerUrl'
  | 'followingCount'
>

/**
 * The ten steps, in their order, after "Answer 3 questions" while the account has no saved answers
 * (specs/onboarding OB3-19: it is not offered otherwise, so it never shows as done). First, joining groups and following someone (specs/onboarding
 * D-06): they fill Following, and whoever skipped the onboarding finds them here. The investor quiz
 * after them, while it is on and not finished (specs/investor-quiz QZ-15), and first once started:
 * "Continue later" leads here, and only the first pending steps show. Then what
 * LinkedIn's suggestions ask first (PS-02). A step is done when its part is there; the groups, with
 * GROUPS_GOAL joined, or when they could not be counted (`null`: nothing is offered that could not
 * be checked); featuring, with one featured at least.
 */
export function profileSteps(
  profile: StepProfile,
  featuredCount: number,
  groupCount: number | null,
  questionsPending = false,
  quiz: { answered: number; total: number; finished: boolean } | null = null,
): ProfileStep[] {
  // While the quiz is on and not finished (QZ-15): a link to its page, never shown as done.
  const quizStep: ProfileStep[] =
    quiz && !quiz.finished
      ? [
          {
            id: 'quiz',
            done: false,
            field: null,
            quiz: { total: quiz.total, answered: quiz.answered },
          },
        ]
      : []
  const started = quiz !== null && quiz.answered > 0
  return [
    ...(started ? quizStep : []),
    ...(questionsPending
      ? [{ id: 'questions' as const, done: false, field: null, onboarding: 'questions' as const }]
      : []),
    {
      id: 'groups',
      done: groupCount === null || groupCount >= GROUPS_GOAL,
      field: null,
      onboarding: 'groups',
    },
    { id: 'people', done: profile.followingCount > 0, field: null, onboarding: 'people' },
    ...(started ? [] : quizStep),
    { id: 'avatar', done: profile.avatarUrl !== null, field: 'avatar' },
    { id: 'headline', done: profile.headline !== null, field: 'headline' },
    { id: 'bio', done: profile.bio !== null, field: 'bio' },
    {
      id: 'location',
      done: profile.city !== null || profile.countryCode !== null,
      field: 'location',
    },
    { id: 'links', done: profile.links.length > 0, field: 'links' },
    { id: 'openTo', done: profile.openTo.length > 0, field: 'openTo' },
    { id: 'banner', done: profile.bannerUrl !== null, field: 'banner' },
    { id: 'featured', done: featuredCount > 0, field: null },
  ]
}
