import { z } from 'zod'
import { SEARCH_TABS } from '../lib/search-path'

/** Up to 100 characters, without control characters (specs/search SR-23). */
export const searchTextSchema = z
  .string()
  .trim()
  .max(100)
  .regex(/^[^\p{Cc}]*$/u)

/** A symbol or a market: BRK.B, XAU/USD, XNYS. */
const symbolSchema = z.string().regex(/^[A-Za-z0-9./-]{1,20}$/)

/** Opaque, as the backend's (base64 offsets and dates). */
export const searchCursorSchema = z.string().regex(/^[A-Za-z0-9_\-=.:+/]{1,200}$/)

/**
 * The results page's query (SR-23). What is invalid is ignored, as the backend does: an odd tab is
 * All, an odd cursor the first page. Never a 404.
 */
export const searchParamsSchema = z.object({
  q: searchTextSchema.optional().catch(undefined),
  type: z.enum(SEARCH_TABS).optional().catch(undefined),
  cursor: searchCursorSchema.optional().catch(undefined),
  asset: symbolSchema.optional().catch(undefined),
  exchange: symbolSchema.optional().catch(undefined),
})

export type SearchParams = z.infer<typeof searchParamsSchema>
