import 'server-only'
import { getLocale } from 'next-intl/server'
import { apiRequest, invalidInput, keepValidItems } from '@/lib/api'
import { z } from 'zod'
import {
  onboardingAnswersResponseSchema,
  onboardingQuestionSchema,
  onboardingQuestionsSchema,
  onboardingSuggestionsSchema,
  quizProgressSchema,
  signupPrefillSchema,
  type RawFeedTeaser,
  type RawOnboardingQuestion,
  suggestedCommunitySchema,
  suggestedUserSchema,
  type RawSuggestedCommunity,
  type RawSuggestedUser,
  userSchema,
} from '@/lib/api/contract'
import { communityPath, mentionOf } from '@/lib/communities/paths'
import { allowedImageUrl } from '@/lib/images'
import { isQuizEnabled } from '@/lib/quiz-flag'
import { GROUP_SUGGESTIONS, PEOPLE_SUGGESTIONS } from '../onboarding.constants'
import type {
  FeedTeaser,
  GroupSuggestion,
  Identity,
  Loaded,
  OnboardingQuestion,
  PersonSuggestion,
  QuizEntry,
  SignupPrefill,
  Topic,
} from '../onboarding.types'

const SUGGESTIONS = 'GET /api/v1/onboarding/suggestions'
const failed = { ok: false } as const

/** A text that says something, or null: blanks are nothing. */
const text = (value: string | null | undefined) => value?.trim() || null

/**
 * A group's `topPost` or a person's `latestPost` (R3-6). `type` and `meta` came on 2026-12-23: an
 * older answer is a post. `communityHandle`, when the caller knows it better than the slug ($BTC).
 */
export function toFeedTeaser(raw: RawFeedTeaser, communityHandle?: string): FeedTeaser {
  const base = {
    id: raw.id,
    title: text(raw.title),
    communityHandle: communityHandle ?? (raw.community ? `#${raw.community.slug}` : null),
    authorHandle: raw.author && !raw.author.deleted ? `@${raw.author.username}` : null,
    createdAt: raw.createdAt ?? null,
  }
  const meta = raw.meta ?? {}
  if (raw.type === 'THESIS') {
    return {
      ...base,
      type: 'THESIS',
      conviction: meta.conviction ?? null,
      deadline: meta.deadline ?? null,
    }
  }
  if (raw.type === 'POLL') return { ...base, type: 'POLL', voteCount: meta.voteCount ?? null }
  return {
    ...base,
    type: 'POST',
    score: meta.score ?? null,
    commentCount: meta.commentCount ?? null,
  }
}

const topicsOf = (topics: readonly { slug: string; name: string }[] | undefined): Topic[] =>
  (topics ?? []).map(({ slug, name }) => ({ slug, name }))

export function toGroupSuggestion(raw: RawSuggestedCommunity): GroupSuggestion {
  // An asset's community is mentioned and opened by its symbol ($BTC, /asset/BTC).
  const { handle, path } = mentionOf(raw)
  return {
    handle,
    slug: raw.slug,
    path,
    name: raw.name,
    description: text(raw.description),
    memberCount: raw.memberCount,
    avatarUrl: allowedImageUrl(raw.avatarUrl),
    colorKey: raw.slug,
    match: raw.reason === 'MATCH',
    topics: topicsOf(raw.topics),
    topPost: raw.topPost ? toFeedTeaser(raw.topPost, handle) : null,
  }
}

export function toPersonSuggestion(raw: RawSuggestedUser): PersonSuggestion {
  return {
    id: raw.id,
    username: raw.username,
    handle: `@${raw.username}`,
    path: communityPath('user', raw.username),
    displayName: text(raw.displayName),
    headline: text(raw.headline),
    avatarUrl: allowedImageUrl(raw.avatarUrl),
    accuracyRate: raw.accuracyRate,
    channelSlug: raw.username,
    identity: raw.identity ?? null,
    verified: raw.badges?.includes('LINKEDIN_VERIFIED') ?? false,
    resolvedTheses: raw.resolvedTheses ?? 0,
    communities: (raw.activeCommunities ?? []).map((each) => each.slug).slice(0, 3),
    latestPost: raw.latestPost ? toFeedTeaser(raw.latestPost) : null,
  }
}

export function toOnboardingQuestion(raw: RawOnboardingQuestion): OnboardingQuestion {
  return {
    id: raw.id,
    text: raw.text,
    showIf: raw.showIf
      ? { questionId: raw.showIf.questionId, optionIds: [...raw.showIf.optionIds] }
      : null,
    options: raw.options.map(({ id, text: label }) => ({ id, text: label })),
  }
}

const QUESTIONS = 'GET /api/v1/onboarding/questions'

/** The onboarding's questions in the page's language (R3-3, OB3-05). Public. */
export async function getOnboardingQuestions(): Promise<Loaded<OnboardingQuestion[]>> {
  const result = await apiRequest({
    method: 'GET',
    path: '/api/v1/onboarding/questions',
    query: { locale: await getLocale() },
    schema: onboardingQuestionsSchema,
  })
  if (!result.ok) return failed
  const items = keepValidItems(result.data.items, onboardingQuestionSchema, QUESTIONS)
  return { ok: true, data: items.map(toOnboardingQuestion) }
}

const answersSchema = z.array(z.object({ questionId: z.uuid(), optionId: z.uuid() }))

/**
 * Saves the answers, replacing the saved ones (R3-3): PUT /users/{userId}/onboarding-answers, the
 * session's userId. The ids are checked as UUIDs before the network. A refused answer comes with
 * its `index`.
 */
export async function saveOnboardingAnswersAs(
  userId: string,
  answers: readonly { questionId: string; optionId: string }[],
) {
  if (!answersSchema.safeParse(answers).success) {
    return invalidInput('PUT /api/v1/users/:userId/onboarding-answers')
  }
  return apiRequest({
    method: 'PUT',
    path: '/api/v1/users/:userId/onboarding-answers',
    params: { userId },
    body: { answers },
    schema: onboardingAnswersResponseSchema,
  })
}

/**
 * What the provider gave at sign-up (R3-2, OB3-01): GET /users/{userId}/signup-prefill. Null when
 * it fails: the form starts empty. The photo only from our images' domain.
 */
export async function getSignupPrefillOf(userId: string): Promise<SignupPrefill | null> {
  const result = await apiRequest({
    method: 'GET',
    path: '/api/v1/users/:userId/signup-prefill',
    params: { userId },
    schema: signupPrefillSchema,
  })
  if (!result.ok) return null
  const raw = result.data
  return {
    name: text(raw.name),
    avatarUrl: allowedImageUrl(raw.avatarUrl),
    username: text(raw.usernameSuggestion),
    identity: raw.identitySuggestion,
    isPublic: raw.isPublicSuggestion,
  }
}

/**
 * The account's identity (R3-1), for the order of the steps when the onboarding opens from the
 * profile: GET /users/{userId}. REAL when it fails or does not say, as the backend's default.
 */
export async function getOwnIdentity(userId: string): Promise<Identity> {
  const result = await apiRequest({
    method: 'GET',
    path: '/api/v1/users/:userId',
    params: { userId },
    schema: userSchema.pick({ identity: true }),
  })
  return (result.ok && result.data.identity) || 'REAL'
}

async function suggestions(users: number) {
  return apiRequest({
    method: 'GET',
    path: '/api/v1/onboarding/suggestions',
    query: {
      // Without `interests`, the saved answers' groups first, then the most popular (R3-4).
      // The groups' topics in the page's language (§ 5.4).
      locale: await getLocale(),
      communities: String(GROUP_SUGGESTIONS),
      users: String(users),
    },
    schema: onboardingSuggestionsSchema,
  })
}

/**
 * Groups for the saved answers, then the popular ones (OB3-10): never one the viewer is in, as the
 * backend answers.
 */
export async function getGroupSuggestions(): Promise<Loaded<GroupSuggestion[]>> {
  const result = await suggestions(0)
  if (!result.ok) return failed
  const items = keepValidItems(result.data.communities, suggestedCommunitySchema, SUGGESTIONS)
  return {
    ok: true,
    data: items.filter((each) => each.type !== 'PERSONAL_CHANNEL').map(toGroupSuggestion),
  }
}

/** People to follow (OB3-14). */
export async function getPeopleSuggestions(): Promise<Loaded<PersonSuggestion[]>> {
  const result = await suggestions(PEOPLE_SUGGESTIONS)
  if (!result.ok) return failed
  const items = keepValidItems(result.data.users, suggestedUserSchema, SUGGESTIONS)
  // A deleted account is no one to follow (P-076, specs/backend-answer-1230 BR-03).
  return { ok: true, data: items.filter((user) => !user.deleted).map(toPersonSuggestion) }
}

/**
 * Marks the onboarding as finished or skipped (OB-11): PATCH /users/{userId} with
 * `onboardingCompleted: true`, the userId of the session (api-integration.md § userId explícito).
 * Whether it worked or not: the caller goes on either way.
 */
export async function markOnboardingDone(userId: string): Promise<boolean> {
  const result = await apiRequest({
    method: 'PATCH',
    path: '/api/v1/users/:userId',
    params: { userId },
    body: { userId, onboardingCompleted: true },
    schema: userSchema,
  })
  return result.ok
}

/**
 * The investor quiz's entry in the hint (specs/investor-quiz QZ-14): with the flag on, its total
 * from GET /users/{userId}/quiz. Null with the flag off or when it fails: the hint as before.
 * The quiz feature reads the same route: features do not import each other (design § 5).
 */
export async function getQuizEntryOf(userId: string): Promise<QuizEntry | null> {
  if (!isQuizEnabled()) return null
  const result = await apiRequest({
    method: 'GET',
    path: '/api/v1/users/:userId/quiz',
    params: { userId },
    schema: quizProgressSchema,
  })
  return result.ok && result.data.total > 0 ? { total: result.data.total } : null
}
