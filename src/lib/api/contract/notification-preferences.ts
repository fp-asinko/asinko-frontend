import { z } from 'zod'

/**
 * What each account wants to be told, per type and channel (P-058, implemented 2026-12-10,
 * specs/backend-answer-1210). The types are the notifications' own names (E07): the backend always
 * sends these eight.
 */
export const NOTIFICATION_PREFERENCE_TYPES = [
  'COMMENT_REPLY',
  'MENTION',
  'THESIS_UPDATE',
  'THESIS_RESOLVED',
  'PRICE_ALERT_TRIGGERED',
  'NEW_FOLLOWER',
  'CONTENT_MILESTONE',
  'FOLLOWED_THESIS_RESOLVED',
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
