import { z } from 'zod'
import type { NotificationFilter } from '../notifications.types'

const filterSchema = z.enum(['all', 'unread']).catch('all')

/** ?filter=unread (NC-09); anything else is every notification. */
export function parseNotificationFilter(raw: unknown): NotificationFilter {
  return filterSchema.parse(raw)
}
