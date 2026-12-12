// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { NOTIFICATION_TYPES, notificationSchema } from '@/lib/api/contract'
import {
  countUnread,
  listNotifications,
  readAllNotifications,
  readNotification,
} from './notifications'

const USER = '00000000-0000-4000-8000-0000000000a7'
const context = {
  params: {},
  query: {} as Record<string, string>,
  body: { userId: USER },
  accessToken: `mock-access.${USER}.test`,
}
type Item = { id: string; type: string; count: number; target: unknown; updatedAt: string }
type Page = { items: Item[]; nextCursor: string | null }
const page = (query = {}) => listNotifications({ ...context, query }).body as Page
const unread = () => (countUnread(context).body as { count: number }).count

describe('the notifications mock (E07)', () => {
  it('has every known type, valid, and one this version ignores, in two pages', () => {
    const first = page()
    expect(first.items).toHaveLength(20)
    const items = [...first.items, ...page({ cursor: first.nextCursor }).items]
    const known = items.filter((item) => NOTIFICATION_TYPES.has(item.type))
    expect(items.length - known.length).toBe(1)
    expect(new Set(known.map((item) => item.type))).toEqual(NOTIFICATION_TYPES)
    for (const item of known) expect(notificationSchema.safeParse(item).error).toBeUndefined()
  })

  it('orders by the last event, with grouped ones and one whose content is gone (A2, BN-17)', () => {
    const { items } = page()
    const times = items.map((item) => item.updatedAt)
    expect(times).toEqual([...times].sort().reverse())
    expect(items.some((item) => item.count > 1)).toBe(true)
    expect(items.some((item) => item.type === 'MENTION' && item.target === null)).toBe(true)
  })

  it('marks one, then all, for the caller only', () => {
    expect(unread()).toBe(5)
    const { id } = page({ unreadOnly: 'true' }).items[0]!
    expect(readNotification({ ...context, params: { id } }).status).toBe(200)
    expect(unread()).toBe(4)
    expect(readAllNotifications(context).body).toEqual({ updatedCount: 4 })
    expect(page({ unreadOnly: 'true' }).items).toEqual([])
    expect(countUnread({ ...context, accessToken: null }).body).toEqual({ count: 5 })
  })

  it('refuses another userId', () => {
    const body = { userId: '00000000-0000-4000-8000-0000000000b8' }
    expect(readAllNotifications({ ...context, body }).status).toBe(403)
  })
})
