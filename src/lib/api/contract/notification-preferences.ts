import { z } from 'zod'

/**
 * What each account wants to be told, per type and channel (P-058, proposal, MVP-211,
 * specs/notification-settings). The types are the notifications' own names (E07).
 */
export const NOTIFICATION_PREFERENCE_TYPES = [
  'COMMENT_REPLY',
  'MENTION',
  'THESIS_UPDATE',
  'THESIS_RESOLVED',
  'PRICE_ALERT_TRIGGERED',
] as const

export type NotificationPreferenceType = (typeof NOTIFICATION_PREFERENCE_TYPES)[number]

/** One type: `type` stays a string, since a newer backend may send one this version ignores. */
export const notificationPreferenceSchema = z.object({
  type: z.string().min(1),
  inApp: z.boolean(),
  email: z.boolean(),
})

export type RawNotificationPreference = z.infer<typeof notificationPreferenceSchema>

/** Items one by one (keepValidItems): a broken one is dropped and reported, the rest stays. */
export const notificationPreferencesSchema = z.object({ preferences: z.array(z.unknown()) })
