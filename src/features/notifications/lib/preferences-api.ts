import 'server-only'
import { apiRequest, keepValidItems, type ApiResult } from '@/lib/api'
import {
  notificationPreferenceSchema,
  notificationPreferencesSchema,
  type NotificationPreferenceType,
} from '@/lib/api/contract'
import { PREFERENCE_TYPES, type PreferenceType, type Preferences } from '../notifications.types'

const PATH = '/api/v1/users/:userId/notification-preferences'
const ENDPOINT = `GET ${PATH}`

/** The backend's name of each type (P-058): the notifications' own (E07). */
const BACKEND_TYPE: Record<PreferenceType, NotificationPreferenceType> = {
  reply: 'COMMENT_REPLY',
  mention: 'MENTION',
  thesisUpdate: 'THESIS_UPDATE',
  thesisResolved: 'THESIS_RESOLVED',
  priceAlert: 'PRICE_ALERT_TRIGGERED',
  newFollower: 'NEW_FOLLOWER',
  milestone: 'CONTENT_MILESTONE',
  followedThesis: 'FOLLOWED_THESIS_RESOLVED',
}

/**
 * The backend's list as the panel shows it (NS-04): a type it does not send is on (MVP-211), and
 * one this version does not know is ignored.
 */
function toPreferences(items: readonly unknown[]): Preferences {
  const valid = keepValidItems(items, notificationPreferenceSchema, ENDPOINT)
  const inApp = new Map(valid.map((each) => [each.type, each.inApp]))
  return Object.fromEntries(
    PREFERENCE_TYPES.map((type) => [type, inApp.get(BACKEND_TYPE[type]) ?? true]),
  ) as Preferences
}

/** What this account wants to be told (P-058). The userId always comes from the session. */
export async function getPreferences(userId: string): Promise<ApiResult<Preferences>> {
  const result = await apiRequest({
    method: 'GET',
    path: PATH,
    params: { userId },
    schema: notificationPreferencesSchema,
  })
  return result.ok ? { ok: true, data: toPreferences(result.data.preferences) } : result
}

/** Turns one type on or off in the app; answers all of them, as the backend saved them. */
export async function savePreference(
  userId: string,
  type: PreferenceType,
  inApp: boolean,
): Promise<ApiResult<Preferences>> {
  const result = await apiRequest({
    method: 'PATCH',
    path: PATH,
    params: { userId },
    body: { type: BACKEND_TYPE[type], inApp },
    schema: notificationPreferencesSchema,
  })
  return result.ok ? { ok: true, data: toPreferences(result.data.preferences) } : result
}
