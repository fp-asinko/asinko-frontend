import type { RawPoll } from '@/lib/api/contract'
import { DEMO_USER } from './demo-user'
import { communityById, communitySummary } from './fixtures/communities'
import { mockId } from './fixtures/ids'
import { CREATED_POLLS } from './fixtures/polls'
import { summary } from './fixtures/users'
import type { MockResponse } from './types'

// Creating a poll (E03 `POST /api/v1/polls`, specs/poll-create PL-16), for the demo viewer.
// Validates as the contract says; what it does not say (the length of an option and of its
// description, Q6) is not checked here. Created polls live in this process's memory.

const QUESTION_MAX = 300
const OPTIONS_MIN = 2
const OPTIONS_MAX = 6
const VISIBILITIES = ['ALWAYS', 'ON_VOTE', 'ON_CLOSE'] as const

/** The ids of created polls and of their options, apart from every fixture's (fixtures/ids.ts). */
export const CREATED_POLL_NAMESPACE = 12
export const CREATED_POLL_OPTION_NAMESPACE = 13

let created = 0

const error = (status: number, code: string): MockResponse => ({
  status,
  body: { error: { code, message: 'mock' } },
})
const invalid = () => error(422, 'VALIDATION_ERROR')

type OptionInput = { label: string; description: string | null }

/** Each option `{ label, description? }`: a label with text, a description a string or none. */
function parseOptions(raw: unknown): OptionInput[] | null {
  if (!Array.isArray(raw) || raw.length < OPTIONS_MIN || raw.length > OPTIONS_MAX) return null
  const options: OptionInput[] = []
  for (const each of raw) {
    const { label, description } = (each ?? {}) as Record<string, unknown>
    if (typeof label !== 'string' || !label.trim()) return null
    if (description !== undefined && description !== null && typeof description !== 'string') {
      return null
    }
    options.push({ label: label.trim(), description: description?.trim() || null })
  }
  return options
}

/** The demo viewer as a poll's creator: only what the contract sends (id, username, photo). */
function author() {
  const { id, username, avatarUrl } = summary(DEMO_USER.username)
  return { id, username, avatarUrl }
}

export function createPoll(body: unknown): MockResponse {
  const input = (body ?? {}) as Record<string, unknown>
  if (input.userId !== DEMO_USER.id) return error(403, 'USER_MISMATCH')
  const community = typeof input.communityId === 'string' ? communityById(input.communityId) : null
  if (!community) return error(422, 'INVALID_COMMUNITY')
  // As a post's (Q5, to confirm with the backend): only the viewer's own personal channel.
  if (community.type === 'PERSONAL_CHANNEL' && community.slug !== DEMO_USER.username) {
    return error(403, 'PERSONAL_CHANNEL_OWNER_ONLY')
  }

  const question = typeof input.question === 'string' ? input.question.trim() : ''
  if (!question || question.length > QUESTION_MAX) return invalid()
  const options = parseOptions(input.options)
  if (!options) return invalid()
  const visibility = VISIBILITIES.find((each) => each === input.resultsVisibility)
  if (!visibility) return invalid()
  if (input.allowVoteChange !== undefined && typeof input.allowVoteChange !== 'boolean') {
    return invalid()
  }
  // closesAt: optional, a future date (null or absent: it never closes).
  let closesAt: string | null = null
  if (input.closesAt !== undefined && input.closesAt !== null) {
    const time = typeof input.closesAt === 'string' ? Date.parse(input.closesAt) : NaN
    if (Number.isNaN(time) || time <= Date.now()) return invalid()
    closesAt = new Date(time).toISOString()
  }

  created += 1
  const now = new Date().toISOString()
  // A new poll has no votes: with results hidden until voting, the counts are null (E03).
  const hidden = visibility !== 'ALWAYS'
  const poll: RawPoll = {
    id: mockId(CREATED_POLL_NAMESPACE, created),
    communityId: community.id,
    community: communitySummary(community.slug),
    question,
    options: options.map((option, index) => ({
      id: mockId(CREATED_POLL_OPTION_NAMESPACE, created * 10 + index),
      label: option.label,
      description: option.description,
      position: index,
      voteCount: hidden ? null : 0,
    })),
    closesAt,
    isClosed: false,
    allowVoteChange: input.allowVoteChange ?? true,
    resultsVisibility: visibility,
    totalVotes: hidden ? null : 0,
    commentCount: 0,
    viewerOptionId: null,
    creator: author(),
    creatorType: 'USER',
    publishedAt: now,
    createdAt: now,
  }
  CREATED_POLLS.unshift(poll)
  return { status: 201, body: poll }
}
