import {
  NOTIFICATION_PREFERENCE_TYPES,
  type NotificationPreferenceType,
  type RawNotificationPreference,
} from '@/lib/api/contract'
import { sessionCaller } from './auth'
import type { MockContext, MockResponse } from './types'

// P-058 (specs/notification-settings): each account's choices in this process's memory, so a test
// with its own account never sees another's. A type nobody touched is on (MVP-211).

type Channels = Pick<RawNotificationPreference, 'inApp' | 'email'>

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
    ...(saved?.get(type) ?? { inApp: true, email: true }),
  }))
}

/** GET /users/{userId}/notification-preferences: only the account itself. */
export function getNotificationPreferences({ params, accessToken }: MockContext): MockResponse {
  const userId = params.userId ?? ''
  if (sessionCaller(accessToken) !== userId) return error(403, 'USER_MISMATCH')
  return { status: 200, body: { preferences: preferencesOf(userId) } }
}

/** PATCH /users/{userId}/notification-preferences: one type, either channel or both. */
export function patchNotificationPreferences({
  params,
  body,
  accessToken,
}: MockContext): MockResponse {
  const userId = params.userId ?? ''
  if (sessionCaller(accessToken) !== userId) return error(403, 'USER_MISMATCH')
  const input = (body ?? {}) as Record<string, unknown>
  const { inApp, email } = input
  const isFlag = (value: unknown) => value === undefined || typeof value === 'boolean'
  if (
    !isType(input.type) ||
    !isFlag(inApp) ||
    !isFlag(email) ||
    (inApp === undefined && email === undefined)
  ) {
    return error(422, 'VALIDATION_ERROR')
  }
  const saved = SAVED.get(userId) ?? new Map<NotificationPreferenceType, Channels>()
  const current = saved.get(input.type) ?? { inApp: true, email: true }
  saved.set(input.type, {
    inApp: typeof inApp === 'boolean' ? inApp : current.inApp,
    email: typeof email === 'boolean' ? email : current.email,
  })
  SAVED.set(userId, saved)
  return { status: 200, body: { preferences: preferencesOf(userId) } }
}
