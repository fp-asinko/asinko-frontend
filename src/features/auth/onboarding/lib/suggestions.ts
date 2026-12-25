import type { FeedTeaser, Identity, Topic } from '../onboarding.types'

// What the groups and people steps compute on their own (specs/onboarding R3-4 to R3-6).

/**
 * Your interests (OB3-12): the topics of the groups joined in the step, in the order joined and
 * without repeating. Leaving a group takes its topics, unless another joined group has them.
 */
export function interestsOf(
  joined: readonly string[],
  groups: readonly { slug: string; topics: readonly Topic[] }[],
): Topic[] {
  const seen = new Set<string>()
  const topics: Topic[] = []
  for (const slug of joined) {
    for (const topic of groups.find((group) => group.slug === slug)?.topics ?? []) {
      if (seen.has(topic.slug)) continue
      seen.add(topic.slug)
      topics.push(topic)
    }
  }
  return topics
}

/** Same identity first (OB3-14), keeping the backend's order within each part. */
export function orderByIdentity<T extends { identity: Identity | null }>(
  people: readonly T[],
  identity: Identity,
): T[] {
  return [
    ...people.filter((person) => person.identity === identity),
    ...people.filter((person) => person.identity !== identity),
  ]
}

/**
 * Why a person is suggested (OB3-15): the first group they post in that you joined; without one,
 * their two main groups; without groups, nothing.
 */
export type SuggestionReason =
  { kind: 'shared'; group: string } | { kind: 'main'; groups: [string] | [string, string] }

export function reasonFor(
  person: { communities: readonly string[] },
  joined: readonly string[],
): SuggestionReason | null {
  const shared = person.communities.find((slug) => joined.includes(slug))
  if (shared) return { kind: 'shared', group: shared }
  const [first, second] = person.communities
  if (!first) return null
  return { kind: 'main', groups: second ? [first, second] : [first] }
}

export const TEASER_LIMIT = 3

/**
 * "Your feed, a preview" (OB3-17): the newest first, each post once, up to three. One without a
 * date goes last.
 */
export function teasersOf(
  teasers: readonly (FeedTeaser | null)[],
  limit: number = TEASER_LIMIT,
): FeedTeaser[] {
  const unique = new Map<string, FeedTeaser>()
  for (const teaser of teasers) if (teaser && !unique.has(teaser.id)) unique.set(teaser.id, teaser)
  const time = (teaser: FeedTeaser) => (teaser.createdAt ? Date.parse(teaser.createdAt) || 0 : 0)
  return [...unique.values()].toSorted((a, b) => time(b) - time(a)).slice(0, limit)
}
