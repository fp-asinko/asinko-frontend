import type { EditProfileField, ProfileDetails } from '../communities.types'

/** Groups to join before "Join groups" is done (specs/onboarding D-06). */
export const GROUPS_GOAL = 3

/** A step of "Complete your profile" (specs/profile-showcase PS-02, specs/onboarding OB-13). */
export type ProfileStep = {
  id:
    | 'groups'
    | 'people'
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
  /** The onboarding's step it opens (specs/onboarding OB-13): groups start from the topics. */
  onboarding?: 'interests' | 'people'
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
 * The ten steps, in their order. First, joining groups and following someone (specs/onboarding
 * D-06): they fill Following, and whoever skipped the onboarding finds them here. Then what
 * LinkedIn's suggestions ask first (PS-02). A step is done when its part is there; the groups, with
 * GROUPS_GOAL joined, or when they could not be counted (`null`: nothing is offered that could not
 * be checked); featuring, with one featured at least.
 */
export function profileSteps(
  profile: StepProfile,
  featuredCount: number,
  groupCount: number | null,
): ProfileStep[] {
  return [
    {
      id: 'groups',
      done: groupCount === null || groupCount >= GROUPS_GOAL,
      field: null,
      onboarding: 'interests',
    },
    { id: 'people', done: profile.followingCount > 0, field: null, onboarding: 'people' },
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
