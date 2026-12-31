import { z } from 'zod'

/**
 * What each account wants to be told, per type and channel (P-058, implemented 2026-12-10,
 * specs/backend-answer-1210). The types are the notifications' own names (E07). THESIS_UPDATE and
 * FOLLOWED_THESIS_RESOLVED left on 2026-12-15 (specs/backend-answer-1215); THESIS_VOTE came on
 * 2026-12-17 (specs/backend-answer-1217); GROUP_OWNERSHIP_RECEIVED on 2026-12-30
 * (specs/backend-answer-1230 BR-08): eight.
 */
export const NOTIFICATION_PREFERENCE_TYPES = [
  'COMMENT_REPLY',
  'MENTION',
  'THESIS_RESOLVED',
  'PRICE_ALERT_TRIGGERED',
  'NEW_FOLLOWER',
  'CONTENT_MILESTONE',
  'THESIS_VOTE',
  'GROUP_OWNERSHIP_RECEIVED',
] as const

export type NotificationPreferenceType = (typeof NOTIFICATION_PREFERENCE_TYPES)[number]

/** One type: `type` stays a string, since a newer backend may send one this version ignores. */
export const notificationPreferenceSchema = z.object({
  type: z.string().min(1),
  inApp: z.boolean(),
  email: z.boolean(),
  // Saved, not sent yet (phase C). The front shows only inApp (specs/notification-settings Q1).
  push: z.boolean(),
})

export type RawNotificationPreference = z.infer<typeof notificationPreferenceSchema>

/** Items one by one (keepValidItems): a broken one is dropped and reported, the rest stays. */
export const notificationPreferencesSchema = z.object({ preferences: z.array(z.unknown()) })
