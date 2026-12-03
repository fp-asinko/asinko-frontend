// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { parseNotificationFilter } from './notifications-query.schema'

describe('parseNotificationFilter (NC-09)', () => {
  it('is every notification unless it says unread', () => {
    expect(parseNotificationFilter('unread')).toBe('unread')
    for (const raw of [undefined, 'all', 'x', ['unread']]) {
      expect(parseNotificationFilter(raw)).toBe('all')
    }
  })
})
