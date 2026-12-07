'use server'

import { z } from 'zod'
import type { ActionResult } from '@/lib/result'
import { parsePrefix } from '../lib/prefix'
import { previewSearch } from '../lib/search-api'
import { searchTextSchema } from '../schemas/search-params.schema'
import type { SearchHits } from '../search.types'

const inputSchema = z.string().max(120)

/**
 * The panel's preview (specs/search SR-06, SR-09): the browser never calls the API, it asks through
 * this action. Public: the search works without a session (SR-25). The prefix is taken off here
 * too, so a direct call cannot send it to the backend.
 */
export async function previewSearchAction(raw: unknown): Promise<ActionResult<SearchHits>> {
  const text = inputSchema.safeParse(raw)
  if (!text.success) return { ok: false, error: 'api.errors.INVALID' }
  const { scope, q } = parsePrefix(text.data)
  if (!searchTextSchema.safeParse(q).success) return { ok: false, error: 'api.errors.INVALID' }

  const result = await previewSearch(q, scope)
  return result.ok ? result : { ok: false, error: result.errorKey }
}
