import type { RawNotification } from '@/lib/api/contract'
import { mockCaller } from './auth'
import { COMMENTS_BY_CONTENT } from './fixtures/comments'
import { communityBySlug } from './fixtures/communities'
import { daysAgo, hoursAgo, minutesAgo, mockId } from './fixtures/ids'
import { POLLS } from './fixtures/polls'
import { POSTS } from './fixtures/posts'
import { THESES } from './fixtures/theses'
import { DELETED_USERNAME } from './fixtures/users'
import { paginate } from './paginate'
import type { MockContext, MockResponse } from './types'

// E07 (specs/notifications-center, specs/backend-answer-1210): the same notifications for every
// account, each with its own read marks in this process's memory, so a test with its own account
// never sees another's. The backend's shape (P-056, A2): one of each type, grouped ones, one whose
// content was deleted, and two pages. Ordered by their last event, as the backend does.

const error = (status: number, code: string): MockResponse => ({
  status,
  body: { error: { code, message: code } },
})

type Person = NonNullable<RawNotification['actor']>
type Target = NonNullable<RawNotification['target']>

const person = (username: string): Person => ({ username, displayName: null, avatarUrl: null })

/** An account that was deleted (P-076): `del_…`, without photo (specs/backend-answer-1230 BR-09). */
const gone: Person = { ...person(DELETED_USERNAME), deleted: true }

const cpi = POSTS.find((each) => each.title.startsWith('CPI comes out'))!
const cpiComment = COMMENTS_BY_CONTENT[cpi.id]!.find(
  (each) => each.author.username === DELETED_USERNAME,
)!
const handed = communityBySlug('trading-on-chain')!

const thesisOf = (username: string) =>
  THESES.find((each) => each.creator?.username === username && each.state === 'OPEN')!

const post = POSTS.find((each) => COMMENTS_BY_CONTENT[each.id]?.length)!
const postComment = COMMENTS_BY_CONTENT[post.id]![0]!
const poll = POLLS[0]!
const pollComment = COMMENTS_BY_CONTENT[poll.id]![0]!
const argued = thesisOf('federico')
const against = COMMENTS_BY_CONTENT[argued.id]!.find((each) => each.side === 'CONTRA')!
const own = THESES.find((each) => each.creator?.username === 'demo') ?? thesisOf('maria')

const postTarget = (excerpt: string | null = null): Target => ({
  kind: 'post',
  id: post.id,
  title: post.title,
  assetSymbol: null,
  side: null,
  excerpt,
})

const thesisTarget = (thesis: (typeof THESES)[number], side: Target['side'] = null): Target => ({
  kind: 'thesis',
  id: thesis.id,
  title: thesis.claim,
  assetSymbol: thesis.asset?.symbol ?? null,
  side,
  excerpt: null,
})

/** What a seed must say; the rest takes the backend's defaults for a single event. */
type Seed = Pick<RawNotification, 'type' | 'payload'> &
  Partial<Pick<RawNotification, 'actor' | 'actors' | 'count' | 'target'>>

const SEEDS: { seed: Seed; at: string; since?: string; unread?: boolean }[] = [
  {
    // Grouped (A2): five replies to the same comment, the last three by name.
    at: minutesAgo(12),
    since: hoursAgo(3),
    unread: true,
    seed: {
      type: 'COMMENT_REPLY',
      payload: {
        commentId: postComment.id,
        parentContentType: 'post',
        parentContentId: post.id,
        byUsername: postComment.author.username,
      },
      actor: person(postComment.author.username),
      actors: [person(postComment.author.username), person('federico'), person('maria')],
      count: 5,
      target: postTarget(postComment.body),
    },
  },
  {
    // Grouped by day: two new followers.
    at: minutesAgo(40),
    since: hoursAgo(6),
    unread: true,
    seed: {
      type: 'NEW_FOLLOWER',
      payload: { followerUsername: 'jeppe' },
      actor: person('jeppe'),
      actors: [person('jeppe'), person('federico')],
      count: 2,
      target: null,
    },
  },
  {
    at: hoursAgo(2),
    unread: true,
    seed: {
      type: 'MENTION',
      payload: {
        // As the backend's E07 of 2026-12-23: no parent fields, the target says it.
        contentType: 'comment',
        contentId: against.id,
        byUsername: against.author.username,
      },
      actor: person(against.author.username),
      target: { ...thesisTarget(argued, 'CONTRA'), excerpt: against.body },
    },
  },
  {
    at: hoursAgo(4),
    unread: true,
    seed: {
      type: 'CONTENT_MILESTONE',
      payload: {
        threshold: 10,
        metric: 'UPVOTES',
        contentType: 'post',
        contentId: post.id,
      },
      actor: null,
      target: postTarget(),
    },
  },
  {
    // On a comment: contentId is the content it is under (asinko-app checkMilestones).
    at: hoursAgo(5),
    seed: {
      type: 'CONTENT_MILESTONE',
      payload: {
        threshold: 5,
        metric: 'UPVOTES',
        contentType: 'comment',
        contentId: argued.id,
        commentId: against.id,
      },
      actor: null,
      target: { ...thesisTarget(argued, 'CONTRA'), excerpt: against.body },
    },
  },
  {
    // A poll has no page: no link (specs/notifications-center Q5).
    at: hoursAgo(7),
    unread: true,
    seed: {
      type: 'COMMENT_REPLY',
      payload: {
        commentId: pollComment.id,
        parentContentType: 'poll',
        parentContentId: poll.id,
        byUsername: pollComment.author.username,
      },
      actor: person(pollComment.author.username),
      target: {
        kind: 'poll',
        id: poll.id,
        title: poll.question,
        assetSymbol: null,
        side: null,
        excerpt: pollComment.body,
      },
    },
  },
  {
    // specs/backend-answer-1217: a thesis's step of votes, with its asset.
    at: hoursAgo(6),
    unread: true,
    seed: {
      type: 'THESIS_VOTE',
      payload: { threshold: 5, metric: 'VOTES', contentType: 'thesis', contentId: own.id },
      actor: null,
      target: thesisTarget(own),
    },
  },
  {
    // And as a qualitative thesis says it: no asset (assetSymbol null).
    at: daysAgo(2),
    seed: {
      type: 'THESIS_VOTE',
      payload: { threshold: 1, metric: 'VOTES', contentType: 'thesis', contentId: own.id },
      actor: null,
      target: { ...thesisTarget(own), assetSymbol: null },
    },
  },
  {
    at: daysAgo(1),
    seed: {
      type: 'THESIS_RESOLVED',
      payload: { thesisId: own.id, state: 'CORRECT' },
      actor: null,
      target: thesisTarget(own),
    },
  },
  {
    at: daysAgo(3),
    seed: {
      type: 'MENTION',
      payload: { contentType: 'post', contentId: post.id, byUsername: 'maria' },
      actor: person('maria'),
      target: postTarget(),
    },
  },
  {
    // P-076: a reply by a deleted account still leads to the comment, without its name.
    at: hoursAgo(50),
    seed: {
      type: 'COMMENT_REPLY',
      payload: {
        commentId: cpiComment.id,
        parentContentType: 'post',
        parentContentId: cpi.id,
        byUsername: DELETED_USERNAME,
      },
      actor: gone,
      target: {
        kind: 'post',
        id: cpi.id,
        title: cpi.title,
        assetSymbol: null,
        side: null,
        excerpt: cpiComment.body,
      },
    },
  },
  {
    // P-076: a follower who deleted the account leads nowhere; Jeppe is named, not them.
    at: hoursAgo(60),
    seed: {
      type: 'NEW_FOLLOWER',
      payload: { followerUsername: DELETED_USERNAME },
      actor: gone,
      actors: [gone, person('jeppe')],
      count: 2,
      target: null,
    },
  },
  {
    // 2026-12-30 (BR-07): the group of a deleted account passed to the demo.
    at: hoursAgo(70),
    seed: {
      type: 'GROUP_OWNERSHIP_RECEIVED',
      payload: {
        communityId: handed.id,
        communitySlug: handed.slug,
        communityName: handed.name,
      },
      actor: null,
      target: null,
    },
  },
  {
    // Its thesis is gone: no target, so no link (BN-03).
    at: hoursAgo(80),
    seed: {
      type: 'MENTION',
      payload: { contentType: 'thesis', contentId: mockId(11, 902), byUsername: 'maria' },
      actor: person('maria'),
      target: null,
    },
  },
  {
    at: daysAgo(4),
    seed: {
      type: 'PRICE_ALERT_TRIGGERED',
      payload: { priceAlertId: mockId(11, 900), assetSymbol: 'BTC', triggeredPrice: 90000 },
      actor: null,
      target: null,
    },
  },
  // Enough resolved ones for a second page.
  ...Array.from({ length: 17 }, (_, index) => ({
    at: daysAgo(6 + index),
    seed: {
      type: 'THESIS_RESOLVED' as const,
      payload: {
        thesisId: own.id,
        state: (['INCORRECT', 'CORRECT', 'DISPUTED'] as const)[index % 3]!,
      },
      actor: null,
      target: thesisTarget(own),
    },
  })),
]

/** A type this version does not know (NC-08): ignored, not reported. */
const UNKNOWN = {
  id: mockId(11, 901),
  type: 'DIRECT_MESSAGE_PREVIEW',
  payload: {},
  actor: null,
  actors: [],
  count: 1,
  target: null,
  readAt: daysAgo(5),
  createdAt: daysAgo(5),
  updatedAt: daysAgo(5),
}

const READ_AT = hoursAgo(1)

/** What each account read, on top of the fixtures. */
const READ = new Map<string, Set<string>>()

function listOf(caller: string) {
  const read = READ.get(caller)
  const known = SEEDS.map(({ seed, at, since, unread }, index) => {
    const id = mockId(11, index + 1)
    const actor = seed.actor ?? null
    return {
      actors: actor ? [actor] : [],
      count: 1,
      target: null,
      ...seed,
      actor,
      id,
      createdAt: since ?? at,
      updatedAt: at,
      readAt: unread && !read?.has(id) ? null : READ_AT,
    }
  })
  return [...known, UNKNOWN].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
}

const unreadOf = (caller: string) => listOf(caller).filter((each) => each.readAt === null)

function markRead(caller: string, ids: string[]) {
  READ.set(caller, new Set([...(READ.get(caller) ?? []), ...ids]))
}

const isCaller = (caller: string, body: unknown) =>
  (body as { userId?: unknown } | undefined)?.userId === caller

export function listNotifications({ query, accessToken }: MockContext): MockResponse {
  const caller = mockCaller(accessToken)
  const items = query.unreadOnly === 'true' ? unreadOf(caller) : listOf(caller)
  return { status: 200, body: paginate(items, query.cursor) }
}

export function countUnread({ accessToken }: MockContext): MockResponse {
  return { status: 200, body: { count: unreadOf(mockCaller(accessToken)).length } }
}

export function readNotification({ params, body, accessToken }: MockContext): MockResponse {
  const caller = mockCaller(accessToken)
  if (!isCaller(caller, body)) return error(403, 'USER_MISMATCH')
  if (!listOf(caller).some((each) => each.id === params.id)) return error(404, 'NOT_FOUND')
  markRead(caller, [params.id!])
  return { status: 200, body: listOf(caller).find((each) => each.id === params.id) }
}

export function readAllNotifications({ body, accessToken }: MockContext): MockResponse {
  const caller = mockCaller(accessToken)
  if (!isCaller(caller, body)) return error(403, 'USER_MISMATCH')
  const unread = unreadOf(caller)
  markRead(
    caller,
    unread.map((each) => each.id),
  )
  return { status: 200, body: { updatedCount: unread.length } }
}

export const NOTIFICATION_ID = mockId(11, 1)
