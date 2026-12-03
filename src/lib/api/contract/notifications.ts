import { z } from 'zod'

const contentKind = z.enum(['post', 'poll', 'thesis'])

/**
 * What a notification shows, and which side of a thesis a comment is on (P-056, proposal,
 * specs/notifications-center): the backend sends only ids and a username.
 */
const proposed = {
  actor: z
    .object({
      username: z.string().min(1),
      displayName: z.string().nullable(),
      avatarUrl: z.string().nullable(),
    })
    .nullish(),
  target: z
    .object({
      kind: contentKind,
      id: z.uuid(),
      title: z.string().nullable(),
      assetSymbol: z.string().nullable(),
      side: z.enum(['PRO', 'CONTRA']).nullable(),
      excerpt: z.string().nullable(),
    })
    .nullish(),
}

const base = {
  id: z.uuid(),
  readAt: z.iso.datetime().nullable(),
  createdAt: z.iso.datetime(),
  ...proposed,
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
        parentContentType: contentKind,
        parentContentId: z.uuid(),
        byUsername: z.string().min(1),
      }),
    ]),
  }),
  z.object({
    ...base,
    type: z.literal('THESIS_UPDATE'),
    payload: z.object({ thesisId: z.uuid(), authorUsername: z.string().min(1) }),
  }),
  z.object({
    ...base,
    type: z.literal('THESIS_RESOLVED'),
    payload: z.object({
      thesisId: z.uuid(),
      state: z.enum(['CORRECT', 'INCORRECT', 'DISPUTED', 'CANCELLED']),
    }),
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
])

export type RawNotification = z.infer<typeof notificationSchema>

/** The types this version knows: any other is ignored, as the backend asks (E07). */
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

/** GET /comments/{id}, only for which side of a thesis it argues. */
export const commentSideSchema = z.object({ side: z.enum(['PRO', 'CONTRA']).nullable() })
