import 'server-only'
import { getLocale } from 'next-intl/server'
import { apiRequest, keepValidItems } from '@/lib/api'
import {
  interestSchema,
  interestsSchema,
  onboardingSuggestionsSchema,
  suggestedCommunitySchema,
  suggestedUserSchema,
  type RawSuggestedCommunity,
  type RawSuggestedUser,
  userSchema,
} from '@/lib/api/contract'
import { communityPath, mentionOf } from '@/lib/communities/paths'
import { allowedImageUrl } from '@/lib/images'
import { GROUP_SUGGESTIONS, PEOPLE_SUGGESTIONS } from '../onboarding.constants'
import type { GroupSuggestion, Loaded, PersonSuggestion, Topic } from '../onboarding.types'

const SUGGESTIONS = 'GET /api/v1/onboarding/suggestions'
const failed = { ok: false } as const

/** A text that says something, or null: blanks are nothing. */
const text = (value: string | null | undefined) => value?.trim() || null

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
  }
}

/**
 * The topics to pick in step 1 (OB-04), named in the page's language by the backend (P-065,
 * specs/backend-answer-1215 BA-03). Public: no session needed.
 */
export async function getTopics(): Promise<Loaded<Topic[]>> {
  const result = await apiRequest({
    method: 'GET',
    path: '/api/v1/interests',
    query: { locale: await getLocale() },
    schema: interestsSchema,
  })
  if (!result.ok) return failed
  const items = keepValidItems(result.data.items, interestSchema, 'GET /api/v1/interests')
  return { ok: true, data: items.map(({ slug, name }) => ({ slug, name })) }
}

function suggestions(topics: readonly string[], users: number) {
  return apiRequest({
    method: 'GET',
    path: '/api/v1/onboarding/suggestions',
    query: {
      // Without topics, the most popular (Skip in step 1, Q3).
      ...(topics.length > 0 ? { interests: topics.join(',') } : {}),
      communities: String(GROUP_SUGGESTIONS),
      users: String(users),
    },
    schema: onboardingSuggestionsSchema,
  })
}

/** Groups for the topics picked (OB-06): never one the viewer is in, as the backend answers. */
export async function getGroupSuggestions(
  topics: readonly string[],
): Promise<Loaded<GroupSuggestion[]>> {
  const result = await suggestions(topics, 0)
  if (!result.ok) return failed
  const items = keepValidItems(result.data.communities, suggestedCommunitySchema, SUGGESTIONS)
  return {
    ok: true,
    data: items.filter((each) => each.type !== 'PERSONAL_CHANNEL').map(toGroupSuggestion),
  }
}

/** People to follow for the topics picked (OB-09). */
export async function getPeopleSuggestions(
  topics: readonly string[],
): Promise<Loaded<PersonSuggestion[]>> {
  const result = await suggestions(topics, PEOPLE_SUGGESTIONS)
  if (!result.ok) return failed
  const items = keepValidItems(result.data.users, suggestedUserSchema, SUGGESTIONS)
  return { ok: true, data: items.map(toPersonSuggestion) }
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
