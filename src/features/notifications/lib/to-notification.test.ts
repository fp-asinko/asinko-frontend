// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { notificationSchema } from '@/lib/api/contract'
import { toNotification } from './to-notification'

const id = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`
const person = (username: string) => ({ username, displayName: null, avatarUrl: null })
const maria = person('maria')

/** A single event, as the backend sends it (P-056, A2): no actor and no target unless given. */
const base = {
  id: id(1),
  readAt: null,
  createdAt: '2026-12-01T10:00:00.000Z',
  updatedAt: '2026-12-01T12:00:00.000Z',
  actor: null,
  actors: [],
  count: 1,
  target: null,
}

function map(item: object, postTitle: string | null = null) {
  return toNotification(notificationSchema.parse({ ...base, ...item }), postTitle)
}

const target = (kind: string, side: string | null = null) => ({
  kind,
  id: id(3),
  title: kind === 'poll' ? 'Where does $BTC close?' : 'Hello world',
  assetSymbol: kind === 'thesis' ? 'BTC' : null,
  side,
  excerpt: 'I agree',
})

const reply = (parentContentType: string, side: string | null = null) => ({
  type: 'COMMENT_REPLY',
  payload: { commentId: id(2), parentContentType, parentContentId: id(3), byUsername: 'maria' },
  actor: maria,
  actors: [maria],
  target: target(parentContentType, side),
})

describe('toNotification (specs/notifications-center NC-06, NC-12; specs/backend-answer-1210)', () => {
  it('leads a reply to its comment in the post, at its last event', () => {
    expect(map(reply('post'))).toEqual({
      id: id(1),
      kind: 'reply',
      actor: { username: 'maria', avatarUrl: null },
      others: [],
      count: 1,
      symbol: null,
      price: null,
      milestone: null,
      communityName: null,
      detail: 'I agree',
      href: `/post/${id(3)}/hello-world#comment-${id(2)}`,
      read: false,
      at: base.updatedAt,
    })
  })

  describe('a deleted account (P-076, specs/backend-answer-1230 BR-04)', () => {
    const gone = { ...person('del_7f3a2c91'), deleted: true }

    it('is not named nor shown, and its reply still leads to the comment', () => {
      const item = map({ ...reply('post'), actor: gone, actors: [gone] })
      expect(item.actor).toEqual({ deleted: true })
      expect(item.href).toBe(`/post/${id(3)}/hello-world#comment-${id(2)}`)
      expect(JSON.stringify(item)).not.toContain('del_')
    })

    it('as a follower, leads nowhere, and is left out of the others', () => {
      const item = map({
        type: 'NEW_FOLLOWER',
        payload: { followerUsername: 'del_7f3a2c91' },
        actor: maria,
        actors: [maria, gone, person('juan')],
        count: 3,
      })
      expect(item).toMatchObject({ others: ['juan'], count: 3 })
      const alone = map({
        type: 'NEW_FOLLOWER',
        payload: { followerUsername: 'del_7f3a2c91' },
        actor: gone,
        actors: [gone],
      })
      expect(alone).toMatchObject({ actor: { deleted: true }, href: null })
    })

    it('in an older notice, without actor, is told by its del_ name', () => {
      const item = map({
        type: 'NEW_FOLLOWER',
        payload: { followerUsername: 'del_7f3a2c91' },
      })
      expect(item).toMatchObject({ actor: { deleted: true }, href: null })
    })
  })

  describe('a group that passed to you (GROUP_OWNERSHIP_RECEIVED, BR-07)', () => {
    const handed = (communitySlug: string) => ({
      type: 'GROUP_OWNERSHIP_RECEIVED',
      payload: { communityId: id(5), communitySlug, communityName: 'Group One' },
    })

    it('names the group and leads to it, with nobody in the photo', () => {
      expect(map(handed('GroupOne'))).toMatchObject({
        kind: 'groupOwnership',
        actor: null,
        communityName: 'Group One',
        href: '/hub/GroupOne',
      })
    })

    it('leads nowhere with a slug that is not one', () => {
      expect(map(handed('../settings')).href).toBeNull()
    })
  })

  it('opens the tab of a thesis the argument is on, from its target (BN-03)', () => {
    expect(map(reply('thesis', 'PRO')).href).toBe(`/thesis/${id(3)}#comment-${id(2)}`)
    expect(map(reply('thesis', 'CONTRA')).href).toBe(
      `/thesis/${id(3)}?side=contra#comment-${id(2)}`,
    )
  })

  it('leads nowhere from a poll, which has no page (Q5)', () => {
    expect(map(reply('poll')).href).toBeNull()
  })

  it('leads nowhere once its content was deleted, and says nothing of it (BN-03)', () => {
    expect(map({ ...reply('post'), target: null })).toMatchObject({ href: null, detail: null })
    const resolved = { type: 'THESIS_RESOLVED', payload: { thesisId: id(3), state: 'CORRECT' } }
    expect(map(resolved).href).toBeNull()
  })

  it('names a Thought by the title asked apart: its target has none', () => {
    const thought = { ...reply('post'), target: { ...target('post'), title: null, excerpt: null } }
    expect(map(thought, 'Short thought').href).toBe(`/post/${id(3)}/short-thought#comment-${id(2)}`)
    expect(map(thought).href).toBe(`/post/${id(3)}#comment-${id(2)}`)
  })

  it('tells a mention in a post from one in a thesis or a comment', () => {
    const inPost = { contentType: 'post', contentId: id(3), byUsername: 'maria' }
    expect(map({ type: 'MENTION', payload: inPost, target: target('post') })).toMatchObject({
      kind: 'mention',
      href: `/post/${id(3)}/hello-world`,
    })
    const inThesis = { contentType: 'thesis', contentId: id(3), byUsername: 'maria' }
    expect(map({ type: 'MENTION', payload: inThesis, target: target('thesis') })).toMatchObject({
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
    expect(map({ type: 'MENTION', payload: inComment, target: target('post') })).toMatchObject({
      kind: 'mentionComment',
      href: `/post/${id(3)}/hello-world#comment-${id(2)}`,
    })
  })

  it('links a mention in a comment from its target when the payload has no parent (BA-08)', () => {
    const inComment = { contentType: 'comment', contentId: id(2), byUsername: 'maria' }
    expect(map({ type: 'MENTION', payload: inComment, target: target('post') })).toMatchObject({
      kind: 'mentionComment',
      href: `/post/${id(3)}/hello-world#comment-${id(2)}`,
    })
    expect(
      map({ type: 'MENTION', payload: inComment, target: target('thesis', 'CONTRA') }).href,
    ).toBe(`/thesis/${id(3)}?side=contra#comment-${id(2)}`)
    expect(map({ type: 'MENTION', payload: inComment }).href).toBeNull()
  })

  it('keeps a deleted account’s name from the payload', () => {
    expect(map({ ...reply('post'), actor: null, actors: [] }).actor).toEqual({
      username: 'maria',
      avatarUrl: null,
    })
  })

  it('carries a grouped one’s count and the others, newest first, at most two (BN-06, BN-07)', () => {
    const grouped = map({
      ...reply('post'),
      actors: [maria, person('juan'), person('ana')],
      count: 5,
    })
    expect(grouped).toMatchObject({ count: 5, others: ['juan', 'ana'] })
    expect(grouped.actor).toMatchObject({ username: 'maria' })
  })

  it.each([
    ['CORRECT', 'thesisCorrect'],
    ['INCORRECT', 'thesisIncorrect'],
    ['DISPUTED', 'thesisDisputed'],
    ['CANCELLED', 'thesisCancelled'],
  ])('says how your thesis ended: %s', (state, kind) => {
    const payload = { thesisId: id(3), state }
    expect(map({ type: 'THESIS_RESOLVED', payload, target: target('thesis') })).toMatchObject({
      kind,
      actor: null,
      symbol: 'BTC',
      href: `/thesis/${id(3)}`,
    })
  })

  it('leads a new follower to their profile, grouped by day (BN-08)', () => {
    const juan = person('juan')
    expect(
      map({
        type: 'NEW_FOLLOWER',
        payload: { followerUsername: 'maria' },
        actor: maria,
        actors: [maria, juan],
        count: 2,
      }),
    ).toMatchObject({
      kind: 'newFollower',
      actor: { username: 'maria' },
      others: ['juan'],
      count: 2,
      detail: null,
      href: '/user/maria',
    })
  })

  it('says a milestone’s step and leads to the content (BN-09)', () => {
    const onPost = {
      threshold: 10,
      metric: 'UPVOTES',
      contentType: 'post',
      contentId: id(3),
    }
    expect(
      map({
        type: 'CONTENT_MILESTONE',
        payload: onPost,
        target: { ...target('post'), excerpt: null },
      }),
    ).toMatchObject({
      kind: 'milestone',
      actor: null,
      milestone: { threshold: 10, metric: 'upvotes', on: 'post' },
      href: `/post/${id(3)}/hello-world`,
    })
    const onPoll = { ...onPost, metric: 'POLL_VOTES', contentType: 'poll' }
    expect(
      map({ type: 'CONTENT_MILESTONE', payload: onPoll, target: target('poll') }),
    ).toMatchObject({ milestone: { metric: 'pollVotes', on: 'poll' }, href: null })
  })

  it('leads a milestone on a comment to the comment, under what its target says (BN-09)', () => {
    const payload = {
      threshold: 5,
      metric: 'UPVOTES',
      contentType: 'comment',
      contentId: id(3),
      commentId: id(2),
    }
    expect(
      map({ type: 'CONTENT_MILESTONE', payload, target: target('thesis', 'CONTRA') }),
    ).toMatchObject({
      milestone: { on: 'comment' },
      detail: 'I agree',
      href: `/thesis/${id(3)}?side=contra#comment-${id(2)}`,
    })
  })

  // specs/backend-answer-1217 TV-02 to TV-04.
  it('says a thesis’s step of votes and leads to the thesis, with or without its asset', () => {
    const payload = { threshold: 5, metric: 'VOTES', contentType: 'thesis', contentId: id(3) }
    const claim = { ...target('thesis'), title: 'BTC closes the year above 150k', excerpt: null }
    expect(map({ type: 'THESIS_VOTE', payload, target: claim })).toMatchObject({
      kind: 'thesisVote',
      actor: null,
      symbol: 'BTC',
      milestone: { threshold: 5, metric: 'votes', on: 'thesis' },
      detail: 'BTC closes the year above 150k',
      href: `/thesis/${id(3)}`,
    })
    const qualitative = { ...claim, assetSymbol: null }
    expect(map({ type: 'THESIS_VOTE', payload, target: qualitative })).toMatchObject({
      symbol: null,
      href: `/thesis/${id(3)}`,
    })
  })

  it('leads nowhere once the thesis is gone (TV-03)', () => {
    const payload = { threshold: 5, metric: 'VOTES', contentType: 'thesis', contentId: id(3) }
    expect(map({ type: 'THESIS_VOTE', payload, target: null }).href).toBeNull()
  })

  it('keeps a thesis’s old milestone as it was (TV-04)', () => {
    const payload = { threshold: 10, metric: 'UPVOTES', contentType: 'thesis', contentId: id(3) }
    expect(map({ type: 'CONTENT_MILESTONE', payload, target: target('thesis') })).toMatchObject({
      kind: 'milestone',
      milestone: { threshold: 10, metric: 'upvotes', on: 'thesis' },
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

  it('shows only an allowed photo, and the title when there is no excerpt', () => {
    const actor = { username: 'maria', displayName: 'María', avatarUrl: 'https://evil.test/a.png' }
    expect(map({ ...reply('post'), actor }).actor).toEqual({ username: 'maria', avatarUrl: null })
    expect(map({ ...reply('post'), target: { ...target('post'), excerpt: null } }).detail).toBe(
      'Hello world',
    )
  })
})
