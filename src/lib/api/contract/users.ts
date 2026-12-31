import { z } from 'zod'
import { topicSchema } from './onboarding'

// E01 (docs/references/api/E01-identidad-y-cuenta.md). Raw backend shapes.

/** Short author/creator shape embedded in posts, comments and lists. */
export const userSummarySchema = z.object({
  id: z.uuid(),
  username: z.string(),
  avatarUrl: z.string().nullable(),
  accuracyRate: z.number().nullable().optional(),
  /** P-017 (backend 2026-10-20): in the lists of people; null without a session or for oneself. */
  isFollowedByViewer: z.boolean().nullable().optional(),
  /** In the lists of people too (2026-10-20). */
  displayName: z.string().nullable().optional(),
  /**
   * P-051 (backend 2026-11-25): in your own `following`, whether you marked that person's channel
   * a favorite; null in anyone else's, absent elsewhere.
   */
  isFavorite: z.boolean().nullable().optional(),
  /** P-076 (backend 2026-12-30): a deleted account, as `del_…`. Absent in older mocks: false. */
  deleted: z.boolean().optional(),
})

export const userSchema = z.object({
  id: z.uuid(),
  username: z.string().min(3).max(30),
  usernameChangedAt: z.iso.datetime().nullable(),
  avatarUrl: z.string().nullable(),
  bio: z.string().nullable(),
  /** Only when the viewer is the user. The backend sends null otherwise (the contract says absent). */
  email: z.string().nullable().optional(),
  countryCode: z.string().length(2).nullable(),
  countrySource: z.enum(['IP', 'MANUAL']).nullable(),
  language: z.string().nullable(),
  isPublic: z.boolean(),
  status: z.enum(['ACTIVE', 'INACTIVE', 'BANNED', 'DELETED']),
  createdAt: z.iso.datetime(),
  /** P-019 (proposal, specs/profile-presentation): optional until the backend sends them. */
  headline: z.string().nullable().optional(),
  city: z.string().nullable().optional(),
  links: z.array(z.string()).nullable().optional(),
  /** P-026 (proposal, specs/profile-showcase): what the person is open to; unknown values dropped. */
  openTo: z.array(z.string()).nullable().optional(),
  /**
   * MVP-152 (backend 2026-10-22, specs/onboarding): when the onboarding was finished or skipped;
   * null, not yet. Set with `onboardingCompleted: true` in PATCH /users/{userId}.
   */
  onboardingCompletedAt: z.iso.datetime().nullable().optional(),
  /**
   * The new onboarding (backend answer of 2026-12-23 § 5.2, specs/onboarding revision 3): with your
   * name or with an alias. With ALIAS, `displayName` comes null everywhere. REAL when POST /users
   * does not send it. Optional: older accounts and mocks.
   */
  identity: z.enum(['REAL', 'ALIAS']).optional(),
  /** Only for the owner: the saved name, even with ALIAS (for the settings). Null for anyone else. */
  savedDisplayName: z.string().nullable().optional(),
  /** Read-only: how the account was created; null in old accounts without the data. */
  signupProvider: z.enum(['EMAIL', 'GOOGLE', 'APPLE', 'LINKEDIN']).nullable().optional(),
  /** Only for the owner (§ 5.4): the topics of their groups. Null for anyone else. */
  interests: z.array(topicSchema).nullable().optional(),
  /**
   * P-074 (specs/onboarding R3-7, implemented 2026-12-30, specs/backend-answer-1230 BR-10): when
   * the onboarding's three questions were answered; null, never. Only for the owner. Still optional:
   * an environment without it hides "Answer 3 questions" instead of offering it to everyone.
   */
  onboardingAnsweredAt: z.iso.datetime().nullable().optional(),
})

export const profileSchema = userSchema.extend({
  /** P-011 (backend, 2026-10-13): null when not set or equal to the username (specs/community-pages
   * CP-20). Tier and rating stay out until after the MVP. */
  displayName: z.string().nullable().optional(),
  points: z.number().int(),
  badgeStatus: z.enum(['NONE', 'IDENTITY_VERIFIED', 'INSTITUTIONAL']),
  accuracyRate: z.number().nullable(),
  currentStreak: z.number().int(),
  correctCount: z.number().int(),
  incorrectCount: z.number().int(),
  cancelledCount: z.number().int(),
  isFollowedByViewer: z.boolean().nullable(),
  followerCount: z.number().int(),
  followingCount: z.number().int(),
  /** P-020 (proposal, specs/profile-presentation): the user's own banner. */
  bannerUrl: z.string().nullable().optional(),
  /**
   * The backend's badges (answer of 2026-12-23 § 5.2): `FOUNDER` (the founding cohort, specs/
   * founder-badge) and `LINKEDIN_VERIFIED`. Any badge the front does not know is ignored, so more can
   * come without breaking anything: plain strings, not an enum.
   */
  badges: z.array(z.string()).optional(),
})

export type RawUserSummary = z.infer<typeof userSummarySchema>
export type RawProfile = z.infer<typeof profileSchema>

/** P-035 (proposal): whether a username can be chosen, while it is typed (specs/auth AU-24). */
export const usernameAvailabilitySchema = z.object({ available: z.boolean() })
