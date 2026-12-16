import { z } from 'zod'
import { communityTypeSchema, membershipSchema } from './communities'
import { userSummarySchema } from './users'

// E04: GET /api/v1/search?q=&type=&kind=&asset=&cursor= (MVP-193, docs/references/api/E04).
// Without `type`, up to 10 of each list; with `type`, that list alone, 20 at a time, with
// `nextCursor`. The five keys always come.

export const searchCommunitySchema = z.object({
  id: z.uuid(),
  slug: z.string(),
  name: z.string(),
  type: communityTypeSchema,
  avatarUrl: z.string().nullable(),
  memberCount: z.number().int(),
  /** Whether the viewer is a member; null without a session or if not (P-060, 2026-12-15). */
  viewerMembership: membershipSchema.nullable(),
  /** The group's description, whole, as GET /communities/{slug}; plain text (P-064, 2026-12-15). */
  description: z.string().nullable(),
})

/** A person in the results: the summary of the lists of people, with their visible name. */
export const searchUserSchema = userSummarySchema

/**
 * The lists accept unknown items: each feature keeps the valid ones with `keepValidItems`
 * (`assetSchema`, `searchCommunitySchema`, `searchUserSchema`, the feed's item schema), so a
 * malformed item does not take the whole search down (api-integration.md § Listas).
 */
export const searchResultSchema = z.object({
  assets: z.array(z.unknown()),
  communities: z.array(z.unknown()),
  users: z.array(z.unknown()),
  content: z.array(z.unknown()),
  nextCursor: z.string().nullable(),
})

export type RawSearchResult = z.infer<typeof searchResultSchema>
export type RawSearchCommunity = z.infer<typeof searchCommunitySchema>
export type RawSearchUser = z.infer<typeof searchUserSchema>
