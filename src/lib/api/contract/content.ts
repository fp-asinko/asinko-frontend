import { z } from 'zod'
import { adSchema } from './ads'
import { glossaryTermSchema } from './glossary'
import { communityTypeSchema, membershipSchema } from './communities'
import { userSummarySchema } from './users'

// E03, E04, E05 (docs/references/api/). Raw backend shapes.

/**
 * Resolved mentions ($ asset, @ user, # community). Today only POST /posts returns them; reading
 * endpoints including them is proposal P-001 (docs/references/api/proposals.md).
 */
export const entitySchema = z.object({
  type: z.enum(['TICKER', 'MENTION', 'COMMUNITY']),
  raw: z.string(),
  resolvedId: z.string(),
  /** [start, end) offsets in `body`. */
  position: z.tuple([z.number().int(), z.number().int()]),
})

/** P-004: the community of a piece of content, just what a card needs (always present). */
export const communitySummarySchema = z.object({
  id: z.uuid(),
  slug: z.string(),
  name: z.string(),
  type: communityTypeSchema,
  /** P-010 (in the backend since 2026-10-07): the card's avatar and the viewer's role. */
  avatarUrl: z.string().nullable(),
  viewerMembership: membershipSchema.nullable(),
})

/** A related community of a post or a draft (P-018, backend 2026-10-20). */
export const relatedCommunitySchema = communitySummarySchema.pick({
  id: true,
  slug: true,
  name: true,
  type: true,
  avatarUrl: true,
})

export const postSchema = z.object({
  id: z.uuid(),
  communityId: z.uuid(),
  community: communitySummarySchema,
  /** THOUGHT (backend 2026-10-23, specs/thoughts): no title (""), only its text. */
  type: z.enum(['TEXT', 'LINK', 'IMAGE', 'THOUGHT']),
  title: z.string(),
  /** Markdown. Empty when deleted (P-008), or a post without a body (2026-10-23). */
  body: z.string(),
  url: z.string().nullable(),
  imageUrl: z.string().nullable(),
  /** What the image shows (P-013, 2026-10-13): optional, only IMAGE posts. */
  imageAlt: z.string().nullable().optional(),
  tag: z.string().nullable(),
  /** The ones its author chose, in their order (P-018); [] when deleted. Optional: older mocks. */
  related: z.array(relatedCommunitySchema).optional(),
  /** null when creatorType is SYSTEM. */
  creator: userSummarySchema.nullable(),
  creatorType: z.enum(['USER', 'SYSTEM']),
  score: z.number().int(),
  commentCount: z.number().int(),
  viewerVote: z.union([z.literal(1), z.literal(-1)]).nullable(),
  editedAt: z.iso.datetime().nullable(),
  deleted: z.boolean(),
  publishedAt: z.iso.datetime(),
  createdAt: z.iso.datetime(),
  entities: z.array(entitySchema).optional(),
})

/** PUT /{posts|theses|comments}/{id}/vote (E05). */
export const voteResultSchema = z.object({
  score: z.number().int(),
  viewerVote: z.union([z.literal(1), z.literal(-1)]),
})

export const pollSchema = z.object({
  id: z.uuid(),
  communityId: z.uuid(),
  community: communitySummarySchema,
  question: z.string(),
  /** P-067 (proposed): Markdown under the question. Optional until the backend sends it. */
  description: z.string().nullable().optional(),
  options: z.array(
    z.object({
      id: z.uuid(),
      label: z.string(),
      /** Still sent by the backend; the front no longer shows it (specs/poll-create Q9). */
      description: z.string().nullable(),
      position: z.number().int(),
      /** null while results are hidden from the viewer (resultsVisibility). */
      voteCount: z.number().int().nullable(),
    }),
  ),
  closesAt: z.iso.datetime().nullable(),
  isClosed: z.boolean(),
  allowVoteChange: z.boolean(),
  resultsVisibility: z.enum(['ALWAYS', 'ON_VOTE', 'ON_CLOSE']),
  totalVotes: z.number().int().nullable(),
  /** P-006: without deleted comments, as in Post. */
  commentCount: z.number().int(),
  viewerOptionId: z.uuid().nullable(),
  creator: userSummarySchema.omit({ accuracyRate: true }).nullable(),
  creatorType: z.enum(['USER', 'SYSTEM']),
  publishedAt: z.iso.datetime(),
  createdAt: z.iso.datetime(),
  /** P-067: the description's mentions, as a post's body. */
  entities: z.array(entitySchema).optional(),
})

export type RawComment = {
  id: string
  author: z.infer<typeof userSummarySchema>
  body: string
  parentCommentId: string | null
  side: 'PRO' | 'CONTRA' | null
  score: number
  viewerVote: 1 | -1 | null
  replyCount: number
  editedAt: string | null
  deleted: boolean
  createdAt: string
  replies: RawComment[]
}

/**
 * Comments come with their replies nested inline (E05). With ?replies=false (P-007) only the top
 * level, each with `replies: []` (never absent) and `replyCount` still counting them.
 */
const commentFields = {
  id: z.uuid(),
  author: userSummarySchema,
  body: z.string(),
  parentCommentId: z.uuid().nullable(),
  side: z.enum(['PRO', 'CONTRA']).nullable(),
  score: z.number().int(),
  viewerVote: z.union([z.literal(1), z.literal(-1)]).nullable(),
  replyCount: z.number().int(),
  editedAt: z.iso.datetime().nullable(),
  deleted: z.boolean(),
  createdAt: z.iso.datetime(),
}

export const commentSchema: z.ZodType<RawComment> = z.lazy(() =>
  z.object({ ...commentFields, replies: z.array(commentSchema) }),
)

/**
 * POST /api/v1/{posts|polls}/{id}/comments answers the new comment without `replies` (asinko-app
 * dev, serializeOne; lists always carry the key). Requiring it failed every comment sent against
 * the real backend, though the backend had saved it (bug, 2026-10-24).
 */
export const createdCommentSchema = z.object(commentFields)

/**
 * A post's comments. The tree (not ?q=) may carry its ads, each with where it goes (P-031,
 * specs/ads): one ad that does not hold the shape is left out, not the comments (AD-08).
 */
export const commentListSchema = z.object({
  items: z.array(commentSchema),
  ads: z.array(z.unknown()).optional(),
})

// E11 and E12: a thesis (here, beside the post and the poll: the feed carries it).

export const thesisStateSchema = z.enum([
  'OPEN',
  'EXPIRED',
  'CORRECT',
  'INCORRECT',
  'DISPUTED',
  'CANCELLED',
])

/**
 * "Do you agree?" on a thesis (P-043, specs/thesis-agree): how many said yes and no, the viewer's
 * answer, and whether the viewer can answer (not its author, only while open), as `canCancel`.
 * Also what PUT and DELETE /theses/{id}/agreement answer.
 */
export const thesisAgreementSchema = z.object({
  yes: z.number().int().nonnegative(),
  no: z.number().int().nonnegative(),
  viewerVote: z.enum(['YES', 'NO']).nullable(),
  canVote: z.boolean(),
})

export type RawThesisAgreement = z.infer<typeof thesisAgreementSchema>

/**
 * A thesis (E11), as GET /users/{userId}/theses lists it (E12). A qualitative thesis has no asset,
 * and then no target: `targetPrice` and `targetDirection` come null (the backend's serializer,
 * `asinko-app` lib/api/theses.ts, although E11 types them as required).
 */
export const thesisSchema = z.object({
  id: z.uuid(),
  communityId: z.uuid(),
  community: communitySummarySchema,
  asset: z
    .object({
      id: z.uuid(),
      symbol: z.string(),
      name: z.string(),
      /** P-041 (backend 2026-11-25): the asset's logo, its community's avatar. */
      logoUrl: z.string().nullable(),
      /** P-044 (backend 2026-11-25): today's price, the same fields as GET /assets/{symbol}. */
      price: z.number().nullable(),
      priceChangePct: z.number().nullable(),
      priceUpdatedAt: z.iso.datetime().nullable(),
      priceStale: z.boolean(),
    })
    .nullable(),
  /** Optional since P-042 (backend 2026-11-25): a thesis reads by its bet; null without them. */
  claim: z.string().nullable(),
  reasoning: z.string().nullable(),
  conviction: z.enum(['LOW', 'MEDIUM', 'HIGH', 'EXTREME']),
  deadline: z.iso.datetime(),
  referencePrice: z.number().nullable(),
  referencePriceAt: z.iso.datetime().nullable(),
  targetPrice: z.number().nullable(),
  targetDirection: z.enum(['ABOVE', 'BELOW', 'EQUALS']).nullable(),
  state: thesisStateSchema,
  resolvedAt: z.iso.datetime().nullable(),
  resolutionPrice: z.number().nullable(),
  resolutionSource: z.enum(['AUTOMATIC', 'COMMUNITY', 'ADMIN']).nullable(),
  cancelledAt: z.iso.datetime().nullable(),
  cancellationReason: z.string().nullable(),
  disclaimerAcceptedAt: z.iso.datetime(),
  creator: userSummarySchema
    .extend({
      /**
       * P-045 (backend 2026-11-25): their resolved theses, correct + incorrect. `accuracyRate` is
       * null until 5 (E12): the backend applies the threshold, not the front.
       */
      resolvedCount: z.number().int().nonnegative(),
    })
    .nullable(),
  creatorType: z.enum(['USER', 'SYSTEM']),
  /** P-047 (backend 2026-11-25): its order among its author's theses, from 1; null in the system's. */
  authorSequence: z.number().int().positive().nullable(),
  score: z.number().int(),
  viewerVote: z.union([z.literal(1), z.literal(-1)]).nullable(),
  argumentCounts: z.object({ pro: z.number().int(), contra: z.number().int() }),
  canCancel: z.boolean(),
  /**
   * P-043 (backend 2026-11-25, specs/thesis-agree): who thinks it will happen. A malformed one
   * leaves the thesis without the row, not out of the feed.
   */
  agreement: thesisAgreementSchema.nullable().catch(null),
  publishedAt: z.iso.datetime(),
  createdAt: z.iso.datetime(),
})

export type RawThesis = z.infer<typeof thesisSchema>

/**
 * An update of a thesis by its author (E11), while it is open (specs/thesis-arguments TA-09). The
 * author is the thesis's: the front does not show it again.
 */
export const thesisUpdateSchema = z.object({
  id: z.uuid(),
  body: z.string(),
  createdAt: z.iso.datetime(),
  author: z.object({
    id: z.uuid(),
    username: z.string(),
    avatarUrl: z.string().nullable(),
    deleted: z.boolean().optional(),
  }),
})

/** A thesis's updates: `{ items }`, as E11 says (backend 2026-11-25, P-039; our snapshot was off). */
export const thesisUpdateListSchema = z.object({ items: z.array(thesisUpdateSchema) })

export type RawThesisUpdate = z.infer<typeof thesisUpdateSchema>

/**
 * The assets with the most theses lately (P-040, specs/thesis-form-steps FS-04): their community and
 * how many theses were published in it, the most first.
 */
export const topThesisAssetsSchema = z.object({
  items: z.array(z.object({ community: communitySummarySchema, thesisCount: z.number().int() })),
})

/**
 * Why Explore shows an item (backend 2026-10-20, specs/explore-v1 § 1): `via` only with SIMILAR,
 * `countryCode` only with COUNTRY. `type` stays a string: a new one is no reason, not a broken item.
 */
export const feedReasonSchema = z.object({
  type: z.string(),
  via: communitySummarySchema.omit({ viewerMembership: true }).nullable(),
  countryCode: z
    .string()
    .regex(/^[A-Z]{2}$/)
    .nullable()
    .catch(null),
})

/** A label, not the content: a malformed reason leaves the item without one (EX-02). */
const reasonField = feedReasonSchema.nullable().optional().catch(null)

/** Feed item: discriminated by kind (E04). A thesis since specs/thesis-detail. */
export const feedItemSchema = z.discriminatedUnion('kind', [
  z.object({ kind: z.literal('POST'), content: postSchema, reason: reasonField }),
  z.object({ kind: z.literal('POLL'), content: pollSchema, reason: reasonField }),
  z.object({ kind: z.literal('THESIS'), content: thesisSchema, reason: reasonField }),
  // A post of type THOUGHT, its own card and filter (backend 2026-10-23, specs/thoughts).
  z.object({ kind: z.literal('THOUGHT'), content: postSchema, reason: reasonField }),
  // An ad, where the backend puts it (P-015, P-031, specs/ads AD-01).
  z.object({ kind: z.literal('AD'), content: adSchema, reason: reasonField }),
  // A glossary term, in the Home's feeds (P-032, specs/glossary GL-01).
  z.object({ kind: z.literal('GLOSSARY'), content: glossaryTermSchema, reason: reasonField }),
])

/**
 * A feed page (E04): Following, Explore and a community's feed carry `requestId`, the page the
 * impressions refer to; null for an empty page. A profile's content does not carry it.
 */
export const feedPageSchema = z.object({
  items: z.array(feedItemSchema),
  nextCursor: z.string().nullable(),
  requestId: z.uuid().nullable().optional(),
})

/** What was seen or opened of a feed page (E4-04): one or both per item, merged by the backend. */
export const impressionEventSchema = z.object({
  contentId: z.uuid(),
  type: z.enum(['SEEN', 'OPEN']),
  dwellMs: z
    .number()
    .int()
    .min(0)
    .max(60 * 60 * 1000)
    .optional(),
})

export const MAX_IMPRESSION_EVENTS = 100

/** POST /api/v1/feed/impressions: `userId` is the session's, null without one. Answers 204. */
export const impressionsRequestSchema = z.object({
  userId: z.uuid().nullable(),
  requestId: z.uuid(),
  events: z.array(impressionEventSchema).min(1).max(MAX_IMPRESSION_EVENTS),
})

/**
 * GET /api/v1/users/{userId}/comments (P-012, backend 2026-10-13): a person's comments, newest
 * first, each with where it is, as a profile shows it out of its thread.
 */
export const userCommentSchema = z.object({
  id: z.uuid(),
  author: userSummarySchema,
  body: z.string(),
  parentCommentId: z.uuid().nullable(),
  score: z.number().int(),
  viewerVote: z.union([z.literal(1), z.literal(-1)]).nullable(),
  replyCount: z.number().int(),
  editedAt: z.iso.datetime().nullable(),
  deleted: z.boolean(),
  createdAt: z.iso.datetime(),
  /**
   * The post, poll or thesis it is under: `title` is its title, question or claim. A thesis without
   * a claim has `title: null` and its bet in `thesis` (P-042, backend 2026-11-25); null otherwise.
   */
  content: z.object({
    kind: z.enum(['POST', 'POLL', 'THESIS']),
    id: z.uuid(),
    title: z.string().nullable(),
    community: communitySummarySchema.nullable(),
    // A qualitative thesis has no asset nor target: null each (dev, 2026-11-26).
    thesis: z
      .object({
        assetSymbol: z.string().nullable(),
        targetPrice: z.number().nullable(),
        targetDirection: z.enum(['ABOVE', 'BELOW', 'EQUALS']).nullable(),
        deadline: z.iso.datetime(),
      })
      .nullable()
      .optional(),
  }),
})

export type RawUserComment = z.infer<typeof userCommentSchema>

/**
 * Where a person published lately (P-027, proposal, specs/profile-aside): a community and how many
 * posts. The list takes any item: one malformed is dropped, not the list (keepValidItems).
 */
export const activeCommunitySchema = z.object({
  community: communitySummarySchema,
  postCount: z.number().int().positive(),
})

export const activeCommunitiesSchema = z.object({ items: z.array(z.unknown()) })

export type RawActiveCommunity = z.infer<typeof activeCommunitySchema>

/**
 * A post saved to finish later (P-022, proposal, specs/drafts-tags): what the editor had, in the
 * person's account. Texts are "" when empty; up to 20 per person.
 */
export const draftSchema = z.object({
  id: z.uuid(),
  /** THESIS: a thesis being written (P-038, proposal), its claim in `title` and reasoning in `body`. */
  type: z.enum(['TEXT', 'LINK', 'IMAGE', 'THOUGHT', 'THESIS']),
  title: z.string(),
  body: z.string(),
  url: z.string(),
  imageUrl: z.string().nullable(),
  imageAlt: z.string(),
  tag: z.string().nullable(),
  community: communitySummarySchema.nullable(),
  /** As Post.related (P-018); and when it was first saved (backend 2026-10-20). */
  related: z.array(relatedCommunitySchema).optional(),
  /** What a thesis's draft adds (P-038); null, or absent, in a post's. */
  thesis: z
    .object({
      assetSymbol: z.string().nullable(),
      targetPrice: z.number().nullable(),
      targetDirection: z.enum(['ABOVE', 'BELOW']).nullable(),
      deadline: z.iso.datetime().nullable(),
      conviction: z.enum(['LOW', 'MEDIUM', 'HIGH', 'EXTREME']).nullable(),
    })
    .nullable()
    .optional(),
  createdAt: z.iso.datetime().optional(),
  updatedAt: z.iso.datetime(),
})

export type RawDraft = z.infer<typeof draftSchema>
export type RawPost = z.infer<typeof postSchema>
export type RawPoll = z.infer<typeof pollSchema>
export type RawEntity = z.infer<typeof entitySchema>
export type RawCommunitySummary = z.infer<typeof communitySummarySchema>
export type RawFeedItem = z.infer<typeof feedItemSchema>
/** A user's content in a feed: a post or a poll, not an ad (specs/ads). */
export type RawContentFeedItem = Extract<
  RawFeedItem,
  { kind: 'POST' | 'POLL' | 'THOUGHT' | 'THESIS' }
>
export type RawFeedReason = z.infer<typeof feedReasonSchema>
export type ImpressionEvent = z.infer<typeof impressionEventSchema>
export type ImpressionsRequest = z.infer<typeof impressionsRequestSchema>
