import { z } from 'zod'

const contentKind = z.enum(['post', 'poll', 'thesis'])

const person = z.object({
  username: z.string().min(1),
  displayName: z.string().nullable(),
  avatarUrl: z.string().nullable(),
  /** P-076 (backend 2026-12-30): a deleted account, as `del_…`. Absent in older mocks: false. */
  deleted: z.boolean().optional(),
})

const resolvedState = z.enum(['CORRECT', 'INCORRECT', 'DISPUTED', 'CANCELLED'])

/**
 * What a notification shows (P-056) and how it groups (A2), read when served (implemented
 * 2026-12-10, specs/backend-answer-1210). Always present: an item without them broke the contract.
 */
const base = {
  id: z.uuid(),
  readAt: z.iso.datetime().nullable(),
  createdAt: z.iso.datetime(),
  /** Its last event: the list's order. */
  updatedAt: z.iso.datetime(),
  /**
   * Who caused the last event; null in system notices. A deleted account comes as `del_…` with
   * `deleted: true` (P-076, 2026-12-30); older notices still have it null.
   */
  actor: person.nullable(),
  /** The last three, newest first; [] without actor. */
  actors: z.array(person).max(3),
  /** How many events it groups: 1 when it does not. */
  count: z.number().int().min(1),
  /**
   * Where it happened; null without one (NEW_FOLLOWER) or once deleted. A comment's is the content
   * it is under, with the comment's side and the start of its text.
   */
  target: z
    .object({
      kind: contentKind,
      id: z.uuid(),
      /** The title, the question or the claim: null in a Thought and in a thesis without claim. */
      title: z.string().nullable(),
      assetSymbol: z.string().nullable(),
      side: z.enum(['PRO', 'CONTRA']).nullable(),
      excerpt: z.string().nullable(),
    })
    .nullable(),
}

/** A notification (E07): its payload depends on its type. */
export const notificationSchema = z.discriminatedUnion('type', [
  z.object({
    ...base,
    type: z.literal('COMMENT_REPLY'),
    payload: z.object({
      commentId: z.uuid(),
      parentContentType: contentKind,
      parentContentId: z.uuid(),
      byUsername: z.string().min(1),
    }),
  }),
  z.object({
    ...base,
    type: z.literal('MENTION'),
    payload: z.discriminatedUnion('contentType', [
      z.object({
        contentType: z.enum(['post', 'thesis']),
        contentId: z.uuid(),
        byUsername: z.string().min(1),
      }),
      z.object({
        contentType: z.literal('comment'),
        contentId: z.uuid(),
        // Not in the backend's E07 of 2026-12-23: without them, the target says what it is under.
        parentContentType: contentKind.optional(),
        parentContentId: z.uuid().optional(),
        byUsername: z.string().min(1),
      }),
    ]),
  }),
  z.object({
    ...base,
    type: z.literal('THESIS_RESOLVED'),
    payload: z.object({ thesisId: z.uuid(), state: resolvedState }),
  }),
  z.object({
    ...base,
    type: z.literal('PRICE_ALERT_TRIGGERED'),
    payload: z.object({
      priceAlertId: z.uuid(),
      assetSymbol: z.string().min(1),
      triggeredPrice: z.number(),
    }),
  }),
  // A5: someone started following you. Grouped by day; leads to the actor's profile.
  z.object({
    ...base,
    type: z.literal('NEW_FOLLOWER'),
    payload: z.object({ followerUsername: z.string().min(1) }),
  }),
  // A5: your content reached a step of votes. On a comment, contentId is the content it is under
  // and commentId the comment (asinko-app checkMilestones, 2026-12-11). Theses stopped making them
  // on 2026-12-17 (THESIS_VOTE): `thesis` stays for the ones already made.
  z.object({
    ...base,
    type: z.literal('CONTENT_MILESTONE'),
    payload: z.object({
      threshold: z.number().int().min(1),
      metric: z.enum(['UPVOTES', 'POLL_VOTES']),
      contentType: z.enum(['post', 'poll', 'thesis', 'comment']),
      contentId: z.uuid(),
      commentId: z.uuid().optional(),
    }),
  }),
  // 2026-12-17 (specs/backend-answer-1217): the author's thesis reached a step of votes, for and
  // against added up. No actor (several people cause it); the target is the thesis. Not grouped.
  z.object({
    ...base,
    type: z.literal('THESIS_VOTE'),
    payload: z.object({
      threshold: z.number().int().min(1),
      metric: z.literal('VOTES'),
      contentType: z.literal('thesis'),
      contentId: z.uuid(),
    }),
  }),
  // 2026-12-30 (specs/backend-answer-1230 BR-07): the group of an account that was deleted passed
  // to you. No actor nor target: the payload says which group.
  z.object({
    ...base,
    type: z.literal('GROUP_OWNERSHIP_RECEIVED'),
    payload: z.object({
      communityId: z.uuid(),
      communitySlug: z.string().min(1),
      communityName: z.string().min(1),
    }),
  }),
])

export type RawNotification = z.infer<typeof notificationSchema>

/**
 * The types this version knows: any other is ignored, as the backend asks (E07). THESIS_UPDATE and
 * FOLLOWED_THESIS_RESOLVED left on 2026-12-15 (specs/backend-answer-1215 BA-06): until the backend
 * stops sending them, they are ignored like any unknown type.
 */
export const NOTIFICATION_TYPES: ReadonlySet<string> = new Set(
  notificationSchema.options.map((option) => option.shape.type.value),
)

/** Items one by one (keepValidItems): new types are expected, a broken one does not empty the page. */
export const notificationPageSchema = z.object({
  items: z.array(z.unknown()),
  nextCursor: z.string().nullable(),
})

export const unreadCountSchema = z.object({ count: z.number().int().nonnegative() })

export const readAllSchema = z.object({ updatedCount: z.number().int().nonnegative() })
