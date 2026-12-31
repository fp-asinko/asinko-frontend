import {
  NOTIFICATION_PREFERENCE_TYPES,
  type NotificationPreferenceType,
  type RawNotificationPreference,
} from '@/lib/api/contract'
import { sessionCaller } from './auth'
import type { MockContext, MockResponse } from './types'

// P-058 (implemented 2026-12-10, specs/backend-answer-1210): each account's choices in this
// process's memory, so a test with its own account never sees another's. Always the eight types
// (two left on 2026-12-15, specs/backend-answer-1215; THESIS_VOTE came on 2026-12-17,
// specs/backend-answer-1217; GROUP_OWNERSHIP_RECEIVED on 2026-12-30), with the three channels; a type nobody touched has the backend's
// defaults. In the backend's order (2026-12-17 § 1): the front sorts them its own way.

type Channels = Pick<RawNotificationPreference, 'inApp' | 'email' | 'push'>

const CHANNELS = ['inApp', 'email', 'push'] as const

/** The backend's defaults (2026-12-10 § 4): what asks for attention, yes; what is frequent, no. */
const DEFAULTS: Record<NotificationPreferenceType, Channels> = {
  COMMENT_REPLY: { inApp: true, email: true, push: true },
  MENTION: { inApp: true, email: true, push: true },
  THESIS_RESOLVED: { inApp: true, email: true, push: true },
  PRICE_ALERT_TRIGGERED: { inApp: true, email: true, push: true },
  NEW_FOLLOWER: { inApp: true, email: true, push: false },
  CONTENT_MILESTONE: { inApp: true, email: true, push: false },
  // 2026-12-17: the same as the milestones (specs/backend-answer-1217).
  THESIS_VOTE: { inApp: true, email: true, push: false },
  // 2026-12-30 (specs/backend-answer-1230 BR-09): the backend did not say its defaults; it asks
  // for attention, as a reply.
  GROUP_OWNERSHIP_RECEIVED: { inApp: true, email: true, push: true },
}

const SAVED = new Map<string, Map<NotificationPreferenceType, Channels>>()

const error = (status: number, code: string): MockResponse => ({
  status,
  body: { error: { code, message: code } },
})

function isType(value: unknown): value is NotificationPreferenceType {
  return (NOTIFICATION_PREFERENCE_TYPES as readonly unknown[]).includes(value)
}

const BACKEND_ORDER: readonly NotificationPreferenceType[] = [
  'THESIS_RESOLVED',
  'PRICE_ALERT_TRIGGERED',
  'MENTION',
  'COMMENT_REPLY',
  'NEW_FOLLOWER',
  'CONTENT_MILESTONE',
  'THESIS_VOTE',
  'GROUP_OWNERSHIP_RECEIVED',
]

function preferencesOf(userId: string): RawNotificationPreference[] {
  const saved = SAVED.get(userId)
  return BACKEND_ORDER.map((type) => ({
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
