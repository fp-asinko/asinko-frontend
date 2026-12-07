'use server'

import type { ReactNode } from 'react'
import { setRequestLocale } from 'next-intl/server'
import { z } from 'zod'
import { routing } from '@/i18n/routing'
import type { ActionResult } from '@/lib/result'
import { getViewer } from '@/lib/session'
import { HitItems } from '../components/hit-list'
import { searchHits } from '../lib/search-api'
import { searchCursorSchema, searchTextSchema } from '../schemas/search-params.schema'

const inputSchema = z.object({
  tab: z.enum(['assets', 'groups', 'users']),
  q: searchTextSchema.pipe(z.string().min(1)),
  cursor: searchCursorSchema,
  locale: z.enum(routing.locales),
})

type NextPage = { items: ReactNode; count: number; nextCursor: string | null }

/**
 * The next 20 of the assets, groups or people tab (specs/search SR-18), already rendered on the
 * server, as the feed's "Load more". Public read.
 */
export async function loadMoreHits(raw: unknown): Promise<ActionResult<NextPage>> {
  const parsed = inputSchema.safeParse(raw)
  if (!parsed.success) return { ok: false, error: 'api.errors.INVALID' }

  const { tab, q, cursor, locale } = parsed.data
  setRequestLocale(locale)
  const signedIn = (await getViewer()) !== null
  const result = await searchHits(tab, q, cursor)
  if (!result.ok) return { ok: false, error: result.errorKey }

  const hits = [...result.data.assets, ...result.data.groups, ...result.data.users]
  return {
    ok: true,
    data: {
      items: <HitItems hits={hits} signedIn={signedIn} />,
      count: hits.length,
      nextCursor: result.data.nextCursor,
    },
  }
}
