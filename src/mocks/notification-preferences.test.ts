// @vitest-environment node
import { describe, expect, it } from 'vitest'
import {
  getNotificationPreferences,
  patchNotificationPreferences,
} from './notification-preferences'

const userId = crypto.randomUUID()
const token = `mock-access.${userId}.test`
const context = (body?: unknown, as = token) => ({
  params: { userId },
  query: {},
  body,
  accessToken: as,
})
const inApp = (response: { body?: unknown }, type: string) =>
  (response.body as { preferences: { type: string; inApp: boolean }[] }).preferences.find(
    (each) => each.type === type,
  )?.inApp

describe('notification preferences mock (P-058)', () => {
  it('starts with the eight types, in the backend’s order, with its defaults per channel (backend-answer-1217 TV-08, backend-answer-1230 BR-09)', () => {
    const response = getNotificationPreferences(context())
    expect(response.status).toBe(200)
    const { preferences } = response.body as { preferences: unknown[] }
    expect(preferences).toEqual(
      expect.arrayContaining([
        { type: 'MENTION', inApp: true, email: true, push: true },
        { type: 'NEW_FOLLOWER', inApp: true, email: true, push: false },
        { type: 'CONTENT_MILESTONE', inApp: true, email: true, push: false },
        { type: 'THESIS_VOTE', inApp: true, email: true, push: false },
      ]),
    )
    const types = preferences.map((each) => (each as { type: string }).type)
    expect(types).toEqual([
      'THESIS_RESOLVED',
      'PRICE_ALERT_TRIGGERED',
      'MENTION',
      'COMMENT_REPLY',
      'NEW_FOLLOWER',
      'CONTENT_MILESTONE',
      'THESIS_VOTE',
      'GROUP_OWNERSHIP_RECEIVED',
    ])
    expect(types).not.toContain('THESIS_UPDATE')
    expect(types).not.toContain('FOLLOWED_THESIS_RESOLVED')
  })

  it('saves push on its own and keeps the other channels', () => {
    const response = patchNotificationPreferences(context({ type: 'COMMENT_REPLY', push: false }))
    expect(
      (response.body as { preferences: { type: string }[] }).preferences.find(
        (each) => each.type === 'COMMENT_REPLY',
      ),
    ).toEqual({ type: 'COMMENT_REPLY', inApp: true, email: true, push: false })
  })

  it('keeps a change for that account, and only the channel it was given', () => {
    const response = patchNotificationPreferences(context({ type: 'MENTION', inApp: false }))
    expect(inApp(response, 'MENTION')).toBe(false)
    expect(inApp(getNotificationPreferences(context()), 'MENTION')).toBe(false)
    expect(
      (getNotificationPreferences(context()).body as { preferences: { email: boolean }[] })
        .preferences[1]!.email,
    ).toBe(true)
    const other = crypto.randomUUID()
    const theirs = getNotificationPreferences({
      ...context(),
      params: { userId: other },
      accessToken: `mock-access.${other}.test`,
    })
    expect(inApp(theirs, 'MENTION')).toBe(true)
  })

  it('knows the account of a real session too, on top of the real backend (API_MOCKS=missing)', () => {
    const payload = btoa(JSON.stringify({ sub: userId })).replace(/=+$/, '')
    const real = `eyJhbGciOiJIUzI1NiJ9.${payload}.signature`
    expect(getNotificationPreferences(context(undefined, real)).status).toBe(200)
  })

  it('answers only the account itself', () => {
    const stranger = `mock-access.${crypto.randomUUID()}.test`
    expect(getNotificationPreferences(context(undefined, stranger)).status).toBe(403)
    expect(
      patchNotificationPreferences(context({ type: 'MENTION', inApp: true }, stranger)),
    ).toEqual({ status: 403, body: { error: { code: 'USER_MISMATCH', message: 'USER_MISMATCH' } } })
  })

  it.each([
    ['an unknown type', { type: 'FOLLOW', inApp: false }],
    ['no channel', { type: 'MENTION' }],
    ['a channel that is not a boolean', { type: 'MENTION', inApp: 'no' }],
    ['push that is not a boolean', { type: 'MENTION', push: 1 }],
  ])('refuses %s', (_name, body) => {
    expect(patchNotificationPreferences(context(body)).status).toBe(422)
  })
})
