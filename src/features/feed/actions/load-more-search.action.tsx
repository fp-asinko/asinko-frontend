'use server'

import type { ReactNode } from 'react'
import { setRequestLocale } from 'next-intl/server'
import { z } from 'zod'
import { routing } from '@/i18n/routing'
import type { ActionResult } from '@/lib/result'
import { getViewer } from '@/lib/session'
import { FeedItems } from '../components/feed-items'
import { searchContent } from '../lib/feed-api'

const inputSchema = z.object({
  q: z.string().max(100).optional(),
  asset: z.uuid().optional(),
  cursor: z.string().min(1).max(512),
  locale: z.enum(routing.locales),
})

type NextPage = { items: ReactNode; count: number; nextCursor: string | null }

/**
 * The next 20 posts of a search or of an asset's results (specs/search SR-18, SR-19), rendered on
 * the server as the feed's cards. Public read.
 */
export async function loadMoreSearch(raw: unknown): Promise<ActionResult<NextPage>> {
  const parsed = inputSchema.safeParse(raw)
  if (!parsed.success) return { ok: false, error: 'api.errors.INVALID' }

  const { cursor, locale, q, asset } = parsed.data
  setRequestLocale(locale)
  const signedIn = (await getViewer()) !== null
  const result = await searchContent({ q, asset, cursor }, { signedIn })
  if (!result.ok) return { ok: false, error: result.errorKey }

  return {
    ok: true,
    data: {
      items: <FeedItems items={result.data.items} later />,
      count: result.data.items.length,
      nextCursor: result.data.nextCursor,
    },
  }
}
