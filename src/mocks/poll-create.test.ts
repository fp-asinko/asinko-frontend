import { describe, expect, it } from 'vitest'
import { DEMO_USER } from './demo-user'
import { COMMUNITIES, PERSONAL_CHANNELS } from './fixtures/communities'
import { pollById } from './fixtures/polls'
import { PROFILES } from './fixtures/users'
import { MOCK_ROUTES } from './handlers'
import { createPoll } from './poll-create'
import type { MockContext } from './types'

// specs/poll-create PL-16: the mock creates a poll as the contract says, and the feed and its page
// show it.

const macro = COMMUNITIES.find((each) => each.slug === 'macro')!
const valid = {
  userId: DEMO_USER.id,
  communityId: macro.id,
  question: 'Does the Fed cut again in March?',
  description: ' Inflation keeps cooling. What does #macro think? ',
  options: [{ label: ' Yes ' }, { label: 'No' }],
  closesAt: new Date(Date.now() + 7 * 24 * 3600_000).toISOString(),
  allowVoteChange: false,
  resultsVisibility: 'ON_VOTE',
}

function call(method: string, path: string, context: Partial<MockContext> = {}) {
  const route = MOCK_ROUTES.find((each) => each.method === method && each.path === path)
  if (!route) throw new Error(`No mock for ${method} ${path}`)
  return route.handler({ params: {}, query: {}, body: undefined, ...context })
}

type Created = {
  id: string
  question: string
  description: string | null
  entities: Array<{ type: string; raw: string; position: [number, number] }>
  options: Array<{ label: string; description: string | null; voteCount: number | null }>
  totalVotes: number | null
  allowVoteChange: boolean
  creator: { username: string }
}

describe('createPoll (POST /api/v1/polls)', () => {
  it('creates the poll with its options in order, trimmed, and its votes hidden (ON_VOTE)', async () => {
    const result = await createPoll(valid)
    expect(result.status).toBe(201)
    const poll = result.body as Created
    expect(poll.question).toBe('Does the Fed cut again in March?')
    expect(poll.options.map(({ label, description }) => ({ label, description }))).toEqual([
      { label: 'Yes', description: null },
      { label: 'No', description: null },
    ])
    expect(poll.options.every((option) => option.voteCount === null)).toBe(true)
    expect(poll.totalVotes).toBeNull()
    expect(poll.allowVoteChange).toBe(false)
    expect(poll.creator.username).toBe(DEMO_USER.username)
  })

  it('keeps its description, trimmed, with its mentions resolved (P-067, specs/poll-create Q9)', async () => {
    const poll = (await createPoll(valid)).body as Created
    expect(poll.description).toBe('Inflation keeps cooling. What does #macro think?')
    const [macroMention] = poll.entities
    expect(macroMention).toMatchObject({ type: 'COMMUNITY', raw: '#macro' })
    expect(poll.description!.slice(...macroMention!.position)).toBe('#macro')
  })

  it.each([
    ['without one', {}],
    ['blank', { description: '   ' }],
    ['null', { description: null }],
  ])('has no description %s', async (_, change) => {
    const { description: _unused, ...without } = valid
    const poll = (await createPoll({ ...without, ...change })).body as Created
    expect(poll).toMatchObject({ description: null, entities: [] })
  })

  it('keeps it in memory: GET /polls/:id answers it and the Explore feed shows it first', async () => {
    const { id } = (await createPoll(valid)).body as Created
    expect(pollById(id)).toBeDefined()
    expect((await call('GET', '/api/v1/polls/:id', { params: { id } })).status).toBe(200)
    const feed = (await call('GET', '/api/v1/feed/explore')).body as {
      items: Array<{ kind: string; content: { id: string } }>
    }
    const first = feed.items.find((item) => item.kind !== 'AD' && item.kind !== 'GLOSSARY')
    expect(first?.content.id).toBe(id)
  })

  it("shows another account's poll in its group's feed, never in the demo user's Home", async () => {
    const maria = PROFILES.find((each) => each.username === 'maria')!
    const { id } = (await createPoll({ ...valid, userId: maria.id }, maria.id)).body as Created
    type Feed = { items: Array<{ kind: string; content: { id: string } }> }
    const ids = (feed: unknown) => (feed as Feed).items.map((item) => item.content?.id)
    const home = (await call('GET', '/api/v1/feed/explore')).body
    expect(ids(home)).not.toContain(id)
    const group = (await call('GET', '/api/v1/feed/explore', { query: { community: 'macro' } }))
      .body
    expect(ids(group)).toContain(id)
  })

  it('rejects another user (403) and an unknown community (422)', async () => {
    expect((await createPoll({ ...valid, userId: 'someone-else' })).status).toBe(403)
    expect(
      await createPoll({ ...valid, communityId: '00000000-0000-4000-8000-999999999999' }),
    ).toMatchObject({ status: 422, body: { error: { code: 'INVALID_COMMUNITY' } } })
  })

  it('creates as the account of the session, in its own name (an e2e, out of the demo feeds)', async () => {
    const maria = PROFILES.find((each) => each.username === 'maria')!
    const result = await createPoll({ ...valid, userId: maria.id }, maria.id)
    expect(result).toMatchObject({ status: 201, body: { creator: { username: 'maria' } } })
    // Its own personal channel, never the demo user's.
    const own = PERSONAL_CHANNELS.find((each) => each.slug === 'maria')!
    expect(
      (await createPoll({ ...valid, userId: maria.id, communityId: own.id }, maria.id)).status,
    ).toBe(201)
    const demo = PERSONAL_CHANNELS.find((each) => each.slug === DEMO_USER.username)!
    expect(
      (await createPoll({ ...valid, userId: maria.id, communityId: demo.id }, maria.id)).status,
    ).toBe(403)
    // The demo user's id from another session is not theirs.
    expect((await createPoll(valid, maria.id)).status).toBe(403)
  })

  it('allows only the viewer own personal channel', async () => {
    const other = PERSONAL_CHANNELS.find((each) => each.slug !== DEMO_USER.username)!
    expect((await createPoll({ ...valid, communityId: other.id })).status).toBe(403)
  })

  it.each([
    ['an empty question', { question: '   ' }],
    ['a question over 300 characters', { question: 'a'.repeat(301) }],
    ['a single option', { options: [{ label: 'Yes' }] }],
    ['seven options', { options: Array.from({ length: 7 }, (_, i) => ({ label: `O${i}` })) }],
    ['an empty option', { options: [{ label: 'Yes' }, { label: ' ' }] }],
    [
      'an option description that is not text',
      { options: [{ label: 'Yes', description: 3 }, { label: 'No' }] },
    ],
    ['an option over 120 characters', { options: [{ label: 'a'.repeat(121) }, { label: 'No' }] }],
    [
      'an option description over 300 characters',
      { options: [{ label: 'Yes', description: 'a'.repeat(301) }, { label: 'No' }] },
    ],
    ['a poll description over 2000 characters', { description: 'a'.repeat(2001) }],
    ['a poll description that is not text', { description: 3 }],
    ['an unknown visibility', { resultsVisibility: 'SOMETIMES' }],
    ['a past closing date', { closesAt: '2020-01-01T00:00:00.000Z' }],
    ['allowVoteChange that is not a boolean', { allowVoteChange: 'no' }],
  ])('answers 422 for %s', async (_, change) => {
    expect(await createPoll({ ...valid, ...change })).toMatchObject({
      status: 422,
      body: { error: { code: 'VALIDATION_ERROR' } },
    })
  })

  it('accepts six options and no closing date', async () => {
    const options = Array.from({ length: 6 }, (_, i) => ({ label: `Option ${i + 1}` }))
    const { closesAt: _, ...open } = valid
    expect((await createPoll({ ...open, options })).status).toBe(201)
  })
})
