// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { notificationSchema } from '@/lib/api/contract'
import { toNotification, type Side } from './to-notification'

const id = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`
const base = { id: id(1), readAt: null, createdAt: '2026-12-01T10:00:00.000Z' }

function map(item: object, side: Side | null = null) {
  return toNotification(notificationSchema.parse({ ...base, ...item }), side)
}
const reply = (parentContentType: string) => ({
  type: 'COMMENT_REPLY',
  payload: { commentId: id(2), parentContentType, parentContentId: id(3), byUsername: 'maria' },
})
const target = {
  kind: 'post',
  id: id(3),
  title: 'Hello world',
  assetSymbol: null,
  side: null,
  excerpt: 'I agree',
}

describe('toNotification (specs/notifications-center NC-06, NC-12)', () => {
  it('leads a reply to its comment in the post', () => {
    expect(map(reply('post'))).toEqual({
      id: id(1),
      kind: 'reply',
      actor: { username: 'maria', avatarUrl: null },
      symbol: null,
      price: null,
      detail: null,
      href: `/post/${id(3)}#comment-${id(2)}`,
      read: false,
      createdAt: base.createdAt,
    })
  })

  it('opens the tab of a thesis the argument is on', () => {
    expect(map(reply('thesis'), 'PRO').href).toBe(`/thesis/${id(3)}#comment-${id(2)}`)
    expect(map(reply('thesis'), 'CONTRA').href).toBe(
      `/thesis/${id(3)}?side=contra#comment-${id(2)}`,
    )
  })

  it('leads nowhere from a poll, which has no page (Q5)', () => {
    expect(map(reply('poll')).href).toBeNull()
  })

  it('tells a mention in a post from one in a thesis or a comment', () => {
    const inPost = { contentType: 'post', contentId: id(3), byUsername: 'maria' }
    expect(map({ type: 'MENTION', payload: inPost })).toMatchObject({
      kind: 'mention',
      href: `/post/${id(3)}`,
    })
    const inThesis = { contentType: 'thesis', contentId: id(3), byUsername: 'maria' }
    expect(map({ type: 'MENTION', payload: inThesis })).toMatchObject({
      kind: 'mentionThesis',
      href: `/thesis/${id(3)}`,
    })
    const inComment = {
      contentType: 'comment',
      contentId: id(2),
      parentContentType: 'post',
      parentContentId: id(3),
      byUsername: 'maria',
    }
    expect(map({ type: 'MENTION', payload: inComment })).toMatchObject({
      kind: 'mentionComment',
      href: `/post/${id(3)}#comment-${id(2)}`,
    })
  })

  it('leads a thesis notification to the thesis', () => {
    const payload = { thesisId: id(3), authorUsername: 'maria' }
    expect(map({ type: 'THESIS_UPDATE', payload })).toMatchObject({
      kind: 'thesisUpdate',
      actor: { username: 'maria' },
      href: `/thesis/${id(3)}`,
    })
  })

  it.each([
    ['CORRECT', 'thesisCorrect'],
    ['INCORRECT', 'thesisIncorrect'],
    ['DISPUTED', 'thesisDisputed'],
    ['CANCELLED', 'thesisCancelled'],
  ])('says how a thesis ended: %s', (state, kind) => {
    expect(map({ type: 'THESIS_RESOLVED', payload: { thesisId: id(3), state } })).toMatchObject({
      kind,
      actor: null,
      href: `/thesis/${id(3)}`,
    })
  })

  it('leads a price alert to the asset, its symbol encoded', () => {
    const payload = { priceAlertId: id(4), assetSymbol: 'XAU/USD', triggeredPrice: 4100 }
    expect(map({ type: 'PRICE_ALERT_TRIGGERED', payload })).toMatchObject({
      kind: 'priceAlert',
      symbol: 'XAU/USD',
      price: 4100,
      href: '/asset/XAU%2FUSD',
    })
  })

  it('shows what P-056 adds: the excerpt, the post’s whole address and only an allowed photo', () => {
    const actor = { username: 'maria', displayName: 'María', avatarUrl: 'https://evil.test/a.png' }
    expect(map({ ...reply('post'), actor, target })).toMatchObject({
      actor: { username: 'maria', avatarUrl: null },
      detail: 'I agree',
      href: `/post/${id(3)}/hello-world#comment-${id(2)}`,
    })
    expect(map({ ...reply('post'), target: { ...target, excerpt: null } }).detail).toBe(
      'Hello world',
    )
  })
})
