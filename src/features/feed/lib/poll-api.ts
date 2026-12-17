import 'server-only'
import { cache } from 'react'
import { z } from 'zod'
import { apiRequest, invalidInput, type ApiResult } from '@/lib/api'
import { pollSchema } from '@/lib/api/contract'
import { getViewer } from '@/lib/session'
import type { PollItem } from '../feed.types'
import { mentionEntities, toPollItem } from './mappers'
import { lookupMentions } from './mention-lookup'

const ENDPOINT = 'GET /api/v1/polls/:id'

/** Poll ids are uuids: anything else is not found without asking the backend. */
const pollIdSchema = z.uuid()

/**
 * The poll of its page (specs/poll-create PL-17, PL-19). The id is checked before the request.
 * Never throws: the page turns NOT_FOUND and INVALID into notFound() and anything else into
 * error.tsx. Cached per request: the metadata, the page and its share image ask for the same poll.
 */
export const getPoll = cache(async function getPoll(id: string): Promise<ApiResult<PollItem>> {
  if (!pollIdSchema.safeParse(id).success) return invalidInput(ENDPOINT)
  const [result, viewer] = await Promise.all([
    apiRequest({ method: 'GET', path: '/api/v1/polls/:id', params: { id }, schema: pollSchema }),
    getViewer(),
  ])
  if (!result.ok) return result

  // The description's $ and # mentions (P-067), as a post's page: one that fails stays plain text.
  const mentions = await lookupMentions(mentionEntities([{ kind: 'POLL', content: result.data }]))
  return { ok: true, data: toPollItem(result.data, mentions, viewer !== null) }
})
