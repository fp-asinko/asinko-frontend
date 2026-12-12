import {
  NOTIFICATION_PREFERENCE_TYPES,
  type NotificationPreferenceType,
  type RawNotificationPreference,
} from '@/lib/api/contract'
import { sessionCaller } from './auth'
import type { MockContext, MockResponse } from './types'

// P-058 (implemented 2026-12-10, specs/backend-answer-1210): each account's choices in this
// process's memory, so a test with its own account never sees another's. Always the eight types,
// with the three channels; a type nobody touched has the backend's defaults.

type Channels = Pick<RawNotificationPreference, 'inApp' | 'email' | 'push'>

const CHANNELS = ['inApp', 'email', 'push'] as const

/** The backend's defaults (2026-12-10 § 4): what asks for attention, yes; what is frequent, no. */
const DEFAULTS: Record<NotificationPreferenceType, Channels> = {
  COMMENT_REPLY: { inApp: true, email: true, push: true },
  MENTION: { inApp: true, email: true, push: true },
  THESIS_RESOLVED: { inApp: true, email: true, push: true },
  PRICE_ALERT_TRIGGERED: { inApp: true, email: true, push: true },
  THESIS_UPDATE: { inApp: true, email: true, push: false },
  NEW_FOLLOWER: { inApp: true, email: true, push: false },
  CONTENT_MILESTONE: { inApp: true, email: true, push: false },
  FOLLOWED_THESIS_RESOLVED: { inApp: true, email: false, push: false },
}

const SAVED = new Map<string, Map<NotificationPreferenceType, Channels>>()

const error = (status: number, code: string): MockResponse => ({
  status,
  body: { error: { code, message: code } },
})

function isType(value: unknown): value is NotificationPreferenceType {
  return (NOTIFICATION_PREFERENCE_TYPES as readonly unknown[]).includes(value)
}

function preferencesOf(userId: string): RawNotificationPreference[] {
  const saved = SAVED.get(userId)
  return NOTIFICATION_PREFERENCE_TYPES.map((type) => ({
    type,
    ...(saved?.get(type) ?? DEFAULTS[type]),
  }))
}

/** GET /users/{userId}/notification-preferences: only the account itself. */
export function getNotificationPreferences({ params, accessToken }: MockContext): MockResponse {
  const userId = params.userId ?? ''
  if (sessionCaller(accessToken) !== userId) return error(403, 'USER_MISMATCH')
  return { status: 200, body: { preferences: preferencesOf(userId) } }
}

/** PATCH /users/{userId}/notification-preferences: one type, one channel or several. */
export function patchNotificationPreferences({
  params,
  body,
  accessToken,
}: MockContext): MockResponse {
  const userId = params.userId ?? ''
  if (sessionCaller(accessToken) !== userId) return error(403, 'USER_MISMATCH')
  const input = (body ?? {}) as Record<string, unknown>
  const isFlag = (value: unknown) => value === undefined || typeof value === 'boolean'
  if (
    !isType(input.type) ||
    !CHANNELS.every((channel) => isFlag(input[channel])) ||
    CHANNELS.every((channel) => input[channel] === undefined)
  ) {
    return error(422, 'VALIDATION_ERROR')
  }
  const saved = SAVED.get(userId) ?? new Map<NotificationPreferenceType, Channels>()
  const next = { ...(saved.get(input.type) ?? DEFAULTS[input.type]) }
  for (const channel of CHANNELS) {
    const value = input[channel]
    if (typeof value === 'boolean') next[channel] = value
  }
  saved.set(input.type, next)
  SAVED.set(userId, saved)
  return { status: 200, body: { preferences: preferencesOf(userId) } }
}
