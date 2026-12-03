import type { RawComment, RawNotification } from '@/lib/api/contract'
import { mockCaller } from './auth'
import { COMMENTS_BY_CONTENT } from './fixtures/comments'
import { daysAgo, hoursAgo, minutesAgo, mockId } from './fixtures/ids'
import { POLLS } from './fixtures/polls'
import { POSTS } from './fixtures/posts'
import { THESES } from './fixtures/theses'
import { paginate } from './paginate'
import type { MockContext, MockResponse } from './types'

// E07 (specs/notifications-center): the same notifications for every account, each with its own
// read marks in this process's memory, so a test with its own account never sees another's. One of
// each type, some with what P-056 proposes and some as the backend sends them, and two pages.

const error = (status: number, code: string): MockResponse => ({
  status,
  body: { error: { code, message: code } },
})

const thesisOf = (username: string) =>
  THESES.find((each) => each.creator?.username === username && each.state === 'OPEN')!

const post = POSTS.find((each) => COMMENTS_BY_CONTENT[each.id]?.length)!
const postComment = COMMENTS_BY_CONTENT[post.id]![0]!
const poll = POLLS[0]!
const pollComment = COMMENTS_BY_CONTENT[poll.id]![0]!
const argued = thesisOf('federico')
const against = COMMENTS_BY_CONTENT[argued.id]!.find((each) => each.side === 'CONTRA')!
const own = THESES.find((each) => each.creator?.username === 'demo') ?? thesisOf('maria')

type Seed = Pick<RawNotification, 'type' | 'payload'> & Partial<RawNotification>

const SEEDS: { seed: Seed; createdAt: string; unread?: boolean }[] = [
  {
    createdAt: minutesAgo(12),
    unread: true,
    seed: {
      type: 'COMMENT_REPLY',
      payload: {
        commentId: postComment.id,
        parentContentType: 'post',
        parentContentId: post.id,
        byUsername: postComment.author.username,
      },
      actor: { username: postComment.author.username, displayName: null, avatarUrl: null },
      target: {
        kind: 'post',
        id: post.id,
        title: post.title,
        assetSymbol: null,
        side: null,
        excerpt: postComment.body,
      },
    },
  },
  {
    // As the backend sends it: the side of the argument is asked apart.
    createdAt: hoursAgo(2),
    unread: true,
    seed: {
      type: 'MENTION',
      payload: {
        contentType: 'comment',
        contentId: against.id,
        parentContentType: 'thesis',
        parentContentId: argued.id,
        byUsername: against.author.username,
      },
    },
  },
  {
    createdAt: hoursAgo(5),
    unread: true,
    seed: {
      type: 'COMMENT_REPLY',
      payload: {
        commentId: pollComment.id,
        parentContentType: 'poll',
        parentContentId: poll.id,
        byUsername: pollComment.author.username,
      },
    },
  },
  {
    createdAt: daysAgo(1),
    seed: {
      type: 'THESIS_RESOLVED',
      payload: { thesisId: own.id, state: 'CORRECT' },
      target: {
        kind: 'thesis',
        id: own.id,
        title: null,
        assetSymbol: own.asset?.symbol ?? 'BTC',
        side: null,
        excerpt: null,
      },
    },
  },
  {
    createdAt: daysAgo(2),
    seed: {
      type: 'THESIS_UPDATE',
      payload: { thesisId: argued.id, authorUsername: 'federico' },
    },
  },
  {
    createdAt: daysAgo(3),
    seed: {
      type: 'MENTION',
      payload: { contentType: 'post', contentId: post.id, byUsername: 'maria' },
    },
  },
  {
    createdAt: daysAgo(4),
    seed: {
      type: 'PRICE_ALERT_TRIGGERED',
      payload: { priceAlertId: mockId(11, 900), assetSymbol: 'BTC', triggeredPrice: 90000 },
    },
  },
  // Enough resolved ones for a second page.
  ...Array.from({ length: 17 }, (_, index) => ({
    createdAt: daysAgo(6 + index),
    seed: {
      type: 'THESIS_RESOLVED' as const,
      payload: {
        thesisId: own.id,
        state: (['INCORRECT', 'CORRECT', 'DISPUTED'] as const)[index % 3]!,
      },
    },
  })),
]

/** A type this version does not know (NC-08): ignored, not reported. */
const UNKNOWN = {
  id: mockId(11, 901),
  type: 'NEW_FOLLOWER',
  payload: { byUsername: 'jeppe' },
  readAt: daysAgo(5),
  createdAt: daysAgo(5),
}

const READ_AT = hoursAgo(1)

/** What each account read, on top of the fixtures. */
const READ = new Map<string, Set<string>>()

function listOf(caller: string) {
  const read = READ.get(caller)
  const known = SEEDS.map(({ seed, createdAt, unread }, index) => {
    const id = mockId(11, index + 1)
    return { ...seed, id, createdAt, readAt: unread && !read?.has(id) ? null : READ_AT }
  })
  return [...known, UNKNOWN].sort((a, b) => b.createdAt.localeCompare(a.createdAt))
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

function flatten(comments: readonly RawComment[]): RawComment[] {
  return comments.flatMap((comment) => [comment, ...flatten(comment.replies)])
}

/** GET /comments/{id} (E05): the notifications ask it for an argument's side. */
export function getComment({ params }: MockContext): MockResponse {
  const found = Object.values(COMMENTS_BY_CONTENT)
    .flatMap(flatten)
    .find((each) => each.id === params.id)
  return found ? { status: 200, body: found } : error(404, 'NOT_FOUND')
}

export const NOTIFICATION_ID = mockId(11, 1)
export const COMMENT_ID = against.id
