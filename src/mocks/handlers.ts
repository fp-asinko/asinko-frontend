import { z } from 'zod'
import { withFounder } from './founders'
import {
  assetCatalogSchema,
  assetPageSchema,
  commentListSchema,
  createdCommentSchema,
  communityMemberSchema,
  communitySchema,
  interestsSchema,
  onboardingAnswersResponseSchema,
  onboardingQuestionsSchema,
  quizContentSchema,
  quizProgressSchema,
  quizStatsSchema,
  onboardingSuggestionsSchema,
  signupPrefillSchema,
  favoriteResponseSchema,
  feedItemSchema,
  feedPageSchema,
  impressionsRequestSchema,
  joinResponseSchema,
  notificationPageSchema,
  notificationPreferencesSchema,
  notificationSchema,
  pollSchema,
  postImageUploadSchema,
  readAllSchema,
  profileImageUploadSchema,
  userCommentSchema,
  achievementListSchema,
  activeCommunitiesSchema,
  communityImageUploadSchema,
  widgetListSchema,
  draftSchema,
  featuredListSchema,
  waitlistStatusSchema,
  postSchema,
  profileSchema,
  searchResultSchema,
  thesisAgreementSchema,
  priceHistorySchema,
  thesisSchema,
  thesisUpdateListSchema,
  thesisUpdateSchema,
  topThesisAssetsSchema,
  userSchema,
  unreadCountSchema,
  conversationPageSchema,
  conversationSchema,
  directMessagePageSchema,
  directMessageSchema,
  messagesUnreadSchema,
  usernameAvailabilitySchema,
  userSummarySchema,
  voteResultSchema,
  type RawContentFeedItem,
  type RawDraft,
  type RawFeedItem,
  type RawFeedReason,
} from '@/lib/api/contract'
import { noContentSchema, paginatedSchema } from '@/lib/api/schemas'
import { emailOf, mockCaller } from './auth'
import { DEMO_USER } from './demo-user'
import { AD_EVERY, randomAds } from './fixtures/ads'
import { GLOSSARY_EVERY, randomGlossary } from './fixtures/glossary'
import { ASSETS, assetBySymbol } from './fixtures/assets'
import { COMMENTS_BY_CONTENT } from './fixtures/comments'
import {
  COMMUNITIES,
  communityBySlug,
  communitySummary,
  PERSONAL_CHANNELS,
} from './fixtures/communities'
import { CREATED_POLLS, POLLS, pollById } from './fixtures/polls'
import { POSTS } from './fixtures/posts'
import { PROFILES } from './fixtures/users'
import { commentTree, searchComments } from './comment-tree'
import { withTopPost } from './top-post'
import { followersOf, followingOf, listItem } from './fixtures/follows'
import { membersOf } from './fixtures/members'
import { feedTheses, THESES, thesesBy, thesisById } from './fixtures/theses'
import { answerMockThesis, unanswerMockThesis } from './thesis-agreement'
import { mockSearch } from './search'
import { fold } from '@/lib/text/fold'
import {
  mockInterests,
  mockOnboardingQuestions,
  mockSignupPrefill,
  mockUser,
  onboardingSuggestions,
  option,
  question,
  saveMockOnboardingAnswers,
} from './onboarding'
import { withIdentity } from './thesis-identity'
import { mockAssetPrices } from './asset-prices'
import { createCommunity, updateCommunity } from './community-create'

/** An open thesis and its author's session: what the cancel example needs (specs/thesis-detail). */
const OPEN_THESIS = THESES.find((each) => each.state === 'OPEN')!
const OPEN_THESIS_TOKEN = `mock-access.${OPEN_THESIS.creator!.id}.example`

/** Who reads notifications in the examples: not the demo, whose own stay unread. */
const EXAMPLE_READER = OPEN_THESIS.creator!.id
const EXAMPLE_READER_TOKEN = OPEN_THESIS_TOKEN

/** Another open one and its author: the update example's, apart from the one cancelled above. */
const OTHER_OPEN_THESIS = THESES.find(
  (each) => each.state === 'OPEN' && each.creator?.id !== OPEN_THESIS.creator!.id,
)!
const OTHER_OPEN_TOKEN = `mock-access.${OTHER_OPEN_THESIS.creator!.id}.example`
import { listAchievements } from './achievements'
import { userComments, userContent, activeCommunities } from './user-activity'
import { createDraft, deleteDraft, listDrafts, SEED_DRAFT_ID, updateDraft } from './drafts'
import { addFeatured, listFeatured, removeFeatured } from './featured'
import { joinWaitlist, waitlistStatus } from './waitlists'
import { listWidgets, saveWidgets, signCommunityImageUpload } from './widgets'
import { isProposedUserChange, updateUser } from './profile-edit'
import { signProfileImageUpload } from './profile-image'
import {
  countUnread,
  listNotifications,
  NOTIFICATION_ID,
  readAllNotifications,
  readNotification,
} from './notifications'
import {
  getNotificationPreferences,
  patchNotificationPreferences,
} from './notification-preferences'
import { paginate } from './paginate'
import {
  acceptRequest,
  blockedInMessages,
  blockUser,
  countMessagesUnread,
  declineRequest,
  getConversation,
  listConversations,
  listMessages,
  listRequests,
  messagingFollows,
  openConversation,
  readConversation,
  SEEDED,
  sendMessage,
} from './messages'
import {
  mockQuizContent,
  mockQuizProgress,
  mockQuizStats,
  quizOptionId,
  quizQuestionId,
  resetMockQuiz,
  saveMockQuizAnswers,
} from './quiz'
import { signPostImageUpload } from './post-image'
import { checkMockUsername, createMockProfile } from './sign-up'
import {
  createThesisDraft,
  deleteThesisDraft,
  isThesisDraftId,
  SEED_THESIS_DRAFT_ID,
  updateThesisDraft,
  withThesisDrafts,
} from './thesis-drafts'
import {
  asSeenBy,
  cancelMockThesis,
  createMockThesis,
  createMockThesisUpdate,
  listMockThesisUpdates,
  removeMockThesisVote,
  topThesisAssets,
  voteMockThesis,
} from './theses'
import type { MockContext, MockExtension, MockResponse, MockRoute } from './types'
import { addFavorite, joinCommunity, leaveCommunity, removeFavorite } from './memberships'
import {
  commentsOf,
  createComment,
  createPost,
  DEMO_POST_ID,
  findPost,
  removeCommentVote,
  voteComment,
} from './posting'
import { createPoll } from './poll-create'
import { removePostVote, votePoll, votePost } from './votes'

const notFound = { status: 404, body: { error: { code: 'NOT_FOUND', message: 'mock' } } }
const invalid = { status: 422, body: { error: { code: 'VALIDATION_ERROR', message: 'mock' } } }

/** Whether the demo viewer marked this person's channel a favorite (specs/favorites). */
function channelFavorite(userId: string) {
  return (
    PERSONAL_CHANNELS.find((each) => each.createdByProfileId === userId)?.viewerIsFavorite === true
  )
}
const validationError = {
  status: 422,
  body: { error: { code: 'VALIDATION_ERROR', message: 'mock' } },
}

const noRequest: MockContext = { params: {}, query: {}, body: undefined }

/**
 * Newest first, posts, thoughts and polls mixed (E04). Deleted posts stay: the UI shows them as
 * deleted. A post of type THOUGHT is its own kind, as the backend (2026-10-23, specs/thoughts).
 */
const FEED: RawContentFeedItem[] = [
  ...POSTS.map((content) =>
    content.type === 'THOUGHT'
      ? { kind: 'THOUGHT' as const, content }
      : { kind: 'POST' as const, content },
  ),
  ...POLLS.map((content) => ({ kind: 'POLL' as const, content })),
].sort((a, b) => b.content.publishedAt.localeCompare(a.content.publishedAt))

/**
 * The feed with its theses, read on each request: one written or cancelled with mocks shows as it
 * is, and `canCancel` is the caller's (specs/thesis-detail TD-20).
 */
function feedWithTheses(
  accessToken: string | null | undefined,
  communityId?: string,
): RawContentFeedItem[] {
  const caller = mockCaller(accessToken)
  return [
    ...FEED,
    // Polls created with POST /polls, the newest first (specs/poll-create PL-14): in their group's
    // feed, and elsewhere only for whoever created them. One made by an e2e account stays out of
    // the Home the other tests count (as theses made by them stay out of every feed).
    ...CREATED_POLLS.filter(
      (poll) => poll.communityId === communityId || poll.creator?.id === caller,
    ).map((content) => ({ kind: 'POLL' as const, content })),
    ...feedTheses().map((content) => ({
      kind: 'THESIS' as const,
      content: asSeenBy(content, accessToken),
    })),
  ].sort((a, b) => b.content.publishedAt.localeCompare(a.content.publishedAt))
}

const FEED_KINDS = ['POST', 'THESIS', 'POLL', 'THOUGHT']

/** ?kind=POST or ?kind=POST,POLL narrows the feed; unknown values are ignored (backend dev). */
function byKind(items: RawContentFeedItem[], raw: string | undefined) {
  const kinds = (raw ?? '')
    .split(',')
    .map((each) => each.trim().toUpperCase())
    .filter((each) => FEED_KINDS.includes(each))
  return kinds.length ? items.filter((item) => kinds.includes(item.kind)) : items
}

/** Communities the demo viewer belongs to (drives the Following feed). */
const MEMBER_OF = new Set(COMMUNITIES.filter((c) => c.viewerMembership).map((c) => c.id))

/** A page's requestId (specs/explore-v1): a stable uuid per feed and cursor, as opaque as the real one. */
function requestIdOf(feed: number, cursor: string | undefined) {
  const offset = cursor ? Number(atob(cursor)) || 0 : 0
  return `00000000-0000-4000-8000-${String(feed * 1e6 + offset).padStart(12, '0')}`
}

/** Explore's reasons, in turn (specs/explore-v1 Â§ 4): the four types, as the backend mixes them. */
function withReason(item: RawContentFeedItem, index: number): RawContentFeedItem {
  const { id, slug, name, type, avatarUrl } = communitySummary('macro')
  const reasons: RawFeedReason[] = [
    { type: 'SIMILAR', via: { id, slug, name, type, avatarUrl }, countryCode: null },
    { type: 'COUNTRY', via: null, countryCode: 'AR' },
    { type: 'TRENDING', via: null, countryCode: null },
    { type: 'FOLLOWING', via: null, countryCode: null },
  ]
  return { ...item, reason: reasons[index % reasons.length] }
}

/** An ad of a page, whether it came from a mock or from the backend. */
const isAd = (item: unknown) =>
  typeof item === 'object' && item !== null && 'kind' in item && item.kind === 'AD'

/**
 * An ad after every 10 items of a page, where the backend would put them (P-031, specs/ads AD-01),
 * chosen at random on every request.
 */
function withFeedAds<T>(items: readonly T[]): (T | RawFeedItem)[] {
  const ads = randomAds(Math.floor(items.length / AD_EVERY))
  return items.flatMap((item, index): (T | RawFeedItem)[] =>
    (index + 1) % AD_EVERY === 0
      ? [item, { kind: 'AD' as const, content: ads[(index + 1) / AD_EVERY - 1]!, reason: null }]
      : [item],
  )
}

/**
 * A glossary term after every 8 posts of a Home page, ads not counted (P-032, specs/glossary
 * GL-01), chosen at random on every request.
 */
function withGlossary<T>(items: readonly T[]): (T | RawFeedItem)[] {
  const content = items.filter((item) => !isAd(item)).length
  const terms = randomGlossary(Math.floor(content / GLOSSARY_EVERY))
  let seen = 0
  return items.flatMap((item): (T | RawFeedItem)[] => {
    if (isAd(item)) return [item]
    seen++
    const term = seen % GLOSSARY_EVERY === 0 ? terms[seen / GLOSSARY_EVERY - 1] : undefined
    return term ? [item, { kind: 'GLOSSARY' as const, content: term, reason: null }] : [item]
  })
}

/**
 * A page of a feed, with its requestId (null for an empty one) and its ads, as the backend. The
 * Home's (Explore and Following, no community) also carries glossary terms.
 */
function feedPage(
  feed: number,
  items: RawContentFeedItem[],
  cursor: string | undefined,
  home = false,
) {
  const page = paginate(items, cursor)
  const withAds = withFeedAds(page.items)
  return {
    ...page,
    items: home ? withGlossary(withAds) : withAds,
    requestId: page.items.length ? requestIdOf(feed, cursor) : null,
  }
}

/**
 * A post's comment tree with its ads (P-031, specs/ads AD-04): one under the post and one after
 * every 10 comments in reading order, replies included. Never in a search nor a card's preview.
 */
function treeAds(tree: readonly unknown[]) {
  const order: string[] = []
  // A mock's tree or the backend's, before it is validated: only what has an id counts.
  const walk = (list: readonly unknown[]) => {
    for (const comment of list) {
      if (typeof comment !== 'object' || comment === null) continue
      if ('id' in comment && typeof comment.id === 'string') order.push(comment.id)
      if ('replies' in comment && Array.isArray(comment.replies)) walk(comment.replies)
    }
  }
  walk(tree)
  const after = order.filter((_, index) => (index + 1) % AD_EVERY === 0)
  const [first, ...rest] = randomAds(after.length + 1)
  return [
    { afterCommentId: null, ad: first! },
    ...after.map((id, index) => ({ afterCommentId: id, ad: rest[index]! })),
  ]
}

// Registry of mocked endpoints (api-integration.md Â§ Mocks). Handlers follow what the backend does
// on its dev branch (asinko-app 0cdf243), not only the written contract. API_MOCKS=missing mocks only
// the routes with implemented: false.
export const MOCK_ROUTES: readonly MockRoute[] = [
  // E01: implemented in the backend; mocked for development without it.
  {
    method: 'GET',
    path: '/api/v1/profiles/:identifier',
    kind: 'contract',
    implemented: true,
    schema: profileSchema,
    example: { ...noRequest, params: { identifier: 'maria' } },
    // Seed user of the dev database (asinko-app packages/db/scripts/seed.mjs).
    liveExample: { ...noRequest, params: { identifier: 'maria' } },
    handler: ({ params }) => {
      const profile = PROFILES.find(
        (each) => each.id === params.identifier || each.username === params.identifier,
      )
      // A private profile is a 404 for anyone but its owner (E01).
      return profile && (profile.isPublic || profile.username === 'demo')
        ? { status: 200, body: profile }
        : notFound
    },
  },

  {
    method: 'GET',
    path: '/api/v1/users/:userId/followers',
    kind: 'contract',
    implemented: true,
    schema: paginatedSchema(userSummarySchema),
    example: { ...noRequest, params: { userId: PROFILES[1]!.id } },
    handler: ({ params, query }) => {
      if (!PROFILES.some((each) => each.id === params.userId)) return notFound
      const items = followersOf(params.userId ?? '').map(listItem)
      return { status: 200, body: paginate(items, query.cursor) }
    },
  },
  {
    method: 'GET',
    path: '/api/v1/users/:userId/following',
    kind: 'contract',
    implemented: true,
    schema: paginatedSchema(userSummarySchema),
    example: { ...noRequest, params: { userId: DEMO_USER.id } },
    // P-051 (backend 2026-11-25): your own carries each favorite, and favorites come first.
    handler: ({ params, query, accessToken }) => {
      const caller = mockCaller(accessToken)
      const own = params.userId === caller
      const known = PROFILES.some((each) => each.id === params.userId)
      if (!known && !own) return notFound
      // An account of its own (an e2e's) follows whom the messages mock says, without whom it
      // blocked there (specs/message-compose DNM-5, NM-09).
      const ids = known ? followingOf(params.userId ?? '') : messagingFollows(caller)
      const visible = own ? ids.filter((id) => !blockedInMessages(caller, id)) : ids
      const items = visible.map((id) => ({
        ...listItem(id),
        isFavorite: own ? channelFavorite(id) : null,
      }))
      if (own) items.sort((a, b) => Number(b.isFavorite) - Number(a.isFavorite))
      // P-081 (proposal, specs/message-compose DNM-5): `q` filters before paging. The real backend
      // ignores it until then, and the web filters what comes back either way.
      const term = fold((query.q ?? '').trim().slice(0, 100))
      const found = term
        ? items.filter(
            (each) =>
              fold(each.username).includes(term) || fold(each.displayName ?? '').includes(term),
          )
        : items
      return { status: 200, body: paginate(found, query.cursor) }
    },
  },

  // P-026 (proposal, specs/profile-showcase): a PATCH with "open to" goes to the mock; the rest of
  // the profile (P-019, P-020, P-024 included, backend 2026-10-20), to the backend.
  {
    method: 'PATCH',
    path: '/api/v1/users/:userId',
    kind: 'proposal',
    implemented: false,
    when: (_query, body) => isProposedUserChange(body),
    schema: userSchema,
    example: {
      ...noRequest,
      params: { userId: DEMO_USER.id },
      body: { openTo: ['AMAS', 'MENTORING'] },
    },
    handler: ({ params, body }) => updateUser(params.userId ?? '', body),
  },
  // P-012 (backend, 2026-10-13): what a person published and commented (specs/backend-adoption).
  {
    method: 'GET',
    path: '/api/v1/users/:userId/content',
    kind: 'contract',
    implemented: true,
    schema: paginatedSchema(feedItemSchema),
    example: { ...noRequest, params: { userId: PROFILES[1]!.id }, query: { kind: 'POST,POLL' } },
    handler: ({ params, query }) => {
      const response = userContent(params.userId ?? '', query)
      const body = response.body as { items?: RawFeedItem[] } | undefined
      // A profile's posts carry ads too, as every feed (specs/ads AD-01).
      return response.status === 200 && body?.items
        ? { ...response, body: { ...body, items: withFeedAds(body.items) } }
        : response
    },
  },
  {
    method: 'GET',
    path: '/api/v1/users/:userId/comments',
    kind: 'contract',
    implemented: true,
    schema: paginatedSchema(userCommentSchema),
    example: { ...noRequest, params: { userId: PROFILES[1]!.id } },
    handler: ({ params, query }) => userComments(params.userId ?? '', query.cursor),
  },
  // P-038 (backend 2026-11-25, specs/thesis-drafts): a thesis's drafts, kept apart from a post's in
  // the mock (`when`); the backend takes both on the same routes.
  {
    method: 'POST',
    path: '/api/v1/drafts',
    kind: 'contract',
    implemented: true,
    when: (_query, body) => (body as { type?: unknown } | undefined)?.type === 'THESIS',
    schema: draftSchema,
    example: {
      ...noRequest,
      body: { userId: DEMO_USER.id, type: 'THESIS', title: 'SOL above 300 by June' },
    },
    handler: createThesisDraft,
  },
  {
    method: 'PATCH',
    path: '/api/v1/drafts/:draftId',
    kind: 'contract',
    implemented: true,
    when: (_query, _body, params) => isThesisDraftId(params?.draftId),
    schema: draftSchema,
    example: {
      ...noRequest,
      params: { draftId: SEED_THESIS_DRAFT_ID },
      body: { userId: DEMO_USER.id, type: 'THESIS', title: 'ETH above 5K by the end of the year' },
    },
    handler: updateThesisDraft,
  },
  {
    method: 'DELETE',
    path: '/api/v1/drafts/:draftId',
    kind: 'contract',
    implemented: true,
    when: (_query, _body, params) => isThesisDraftId(params?.draftId),
    schema: noContentSchema,
    example: {
      ...noRequest,
      params: { draftId: SEED_THESIS_DRAFT_ID },
      query: { userId: DEMO_USER.id },
    },
    handler: deleteThesisDraft,
  },
  // P-022 (backend, 2026-10-20): a person's drafts (specs/drafts-tags), with their related ones.
  {
    method: 'GET',
    path: '/api/v1/users/:userId/drafts',
    kind: 'contract',
    implemented: true,
    schema: paginatedSchema(draftSchema),
    example: { ...noRequest, params: { userId: DEMO_USER.id } },
    // With the person's thesis drafts (P-038): someone signed up in the e2e has only those.
    handler: ({ params, accessToken }) => {
      const userId = params.userId ?? ''
      if (userId !== mockCaller(accessToken)) return listDrafts(userId)
      const posts = userId === DEMO_USER.id ? listDrafts(userId) : null
      const items = (posts?.body as { items?: RawDraft[] } | undefined)?.items ?? []
      return { status: 200, body: { items: withThesisDrafts(items, userId), nextCursor: null } }
    },
  },
  {
    method: 'POST',
    path: '/api/v1/drafts',
    kind: 'contract',
    implemented: true,
    schema: draftSchema,
    example: {
      ...noRequest,
      body: { userId: DEMO_USER.id, type: 'TEXT', title: 'Half a thought' },
    },
    handler: ({ body }) => createDraft(body),
  },
  {
    method: 'PATCH',
    path: '/api/v1/drafts/:draftId',
    kind: 'contract',
    implemented: true,
    schema: draftSchema,
    example: {
      ...noRequest,
      params: { draftId: SEED_DRAFT_ID },
      body: { userId: DEMO_USER.id, title: 'x' },
    },
    handler: ({ params, body }) => updateDraft(params.draftId ?? '', body),
  },
  {
    method: 'DELETE',
    path: '/api/v1/drafts/:draftId',
    kind: 'contract',
    implemented: true,
    schema: noContentSchema,
    example: {
      ...noRequest,
      params: { draftId: SEED_DRAFT_ID },
      query: { userId: DEMO_USER.id },
    },
    handler: ({ params, query }) => deleteDraft(params.draftId ?? '', query.userId),
  },
  // P-070 (proposal, specs/season-tokens-banner): the "Notify me at launch" of the Season Tokens
  // banner, a waitlist the backend does not have yet.
  {
    method: 'GET',
    path: '/api/v1/waitlists/:name',
    kind: 'proposal',
    implemented: false,
    schema: waitlistStatusSchema,
    example: { ...noRequest, params: { name: 'season-tokens' }, query: { userId: DEMO_USER.id } },
    handler: ({ params, query }) => waitlistStatus(params.name ?? '', query.userId),
  },
  {
    method: 'PUT',
    path: '/api/v1/waitlists/:name',
    kind: 'proposal',
    implemented: false,
    schema: waitlistStatusSchema,
    example: { ...noRequest, params: { name: 'season-tokens' }, body: { userId: DEMO_USER.id } },
    handler: ({ params, body }) => joinWaitlist(params.name ?? '', body),
  },
  // P-028 (specs/community-widgets): a group's widgets, saved whole by a moderator. The backend's
  // since 2026-12-23 (specs/backend-answer-1223): with API_MOCKS=true, still these.
  {
    method: 'GET',
    path: '/api/v1/communities/:slug/widgets',
    kind: 'contract',
    implemented: true,
    schema: widgetListSchema,
    example: { ...noRequest, params: { slug: 'trading-on-chain' } },
    liveExample: { ...noRequest, params: { slug: 'Macro' } },
    handler: ({ params }) => listWidgets(params.slug ?? ''),
  },
  {
    method: 'PUT',
    path: '/api/v1/communities/:slug/widgets',
    kind: 'contract',
    implemented: true,
    schema: widgetListSchema,
    example: {
      ...noRequest,
      params: { slug: 'trading-on-chain' },
      body: { userId: DEMO_USER.id, items: [] },
    },
    handler: ({ params, body }) => saveWidgets(params.slug ?? '', body),
  },
  // A group's image (the backend's since 2026-10-22, specs/community-create-images CI-07): before
  // the group exists, or a widget's with its communityId (P-029).
  {
    method: 'POST',
    path: '/api/v1/uploads/community-image',
    kind: 'contract',
    implemented: true,
    schema: communityImageUploadSchema,
    example: {
      ...noRequest,
      body: { userId: DEMO_USER.id, contentType: 'image/webp', size: 120_000 },
    },
    handler: ({ body, accessToken }) => signCommunityImageUpload(body, mockCaller(accessToken)),
  },
  // P-027 (backend, 2026-10-20): where a person published lately (specs/profile-aside).
  {
    method: 'GET',
    path: '/api/v1/users/:userId/active-communities',
    kind: 'contract',
    implemented: true,
    schema: activeCommunitiesSchema,
    example: {
      ...noRequest,
      params: { userId: PROFILES[1]!.id },
      query: { days: '90', limit: '20' },
    },
    handler: ({ params, query }) => activeCommunities(params.userId ?? '', query),
  },
  // P-030 (proposal, specs/profile-achievements): a person's trophy case.
  {
    method: 'GET',
    path: '/api/v1/users/:userId/achievements',
    kind: 'proposal',
    implemented: false,
    schema: achievementListSchema,
    example: { ...noRequest, params: { userId: DEMO_USER.id } },
    handler: ({ params }) => listAchievements(params.userId ?? ''),
  },
  // P-025 (backend, 2026-10-20): what a person put at the front of their profile (specs/profile-showcase).
  {
    method: 'GET',
    path: '/api/v1/users/:userId/featured',
    kind: 'contract',
    implemented: true,
    schema: featuredListSchema,
    example: { ...noRequest, params: { userId: PROFILES[1]!.id } },
    handler: ({ params }) => listFeatured(params.userId ?? ''),
  },
  {
    method: 'POST',
    path: '/api/v1/users/:userId/featured',
    kind: 'contract',
    implemented: true,
    schema: featuredListSchema,
    example: {
      ...noRequest,
      params: { userId: DEMO_USER.id },
      body: { userId: DEMO_USER.id, kind: 'post', id: DEMO_POST_ID },
    },
    handler: ({ params, body }) => addFeatured(params.userId ?? '', body),
  },
  {
    method: 'DELETE',
    path: '/api/v1/users/:userId/featured/:kind/:id',
    kind: 'contract',
    implemented: true,
    schema: noContentSchema,
    example: {
      ...noRequest,
      params: { userId: DEMO_USER.id, kind: 'post', id: DEMO_POST_ID },
      query: { userId: DEMO_USER.id },
    },
    handler: ({ params, query }) =>
      removeFeatured(params.userId ?? '', params.kind ?? '', params.id ?? '', query.userId),
  },
  // E01: the profile of an account that is signing up (specs/auth), its user from the Bearer.
  {
    method: 'POST',
    path: '/api/v1/users',
    kind: 'contract',
    implemented: true,
    schema: userSchema,
    // A new account each time it runs: a second profile for the same user is refused.
    get example(): MockContext {
      const id = crypto.randomUUID()
      return {
        ...noRequest,
        body: { username: `new_${id.slice(0, 8)}`, ageConfirmed: true, termsAccepted: true },
        accessToken: `mock-access.${id}.example`,
      }
    },
    handler: createMockProfile,
  },
  // P-035 (backend 2026-11-25): whether a username is free, while the welcome step is typed
  // (specs/auth). Case-insensitive; needs a session, so no liveExample.
  {
    method: 'GET',
    path: '/api/v1/usernames/:username',
    kind: 'contract',
    implemented: true,
    schema: usernameAvailabilitySchema,
    example: { ...noRequest, params: { username: 'maria' }, accessToken: 'mock-access.example' },
    handler: checkMockUsername,
  },
  // E01: editing your own profile (specs/profile-edit), for the demo viewer.
  {
    method: 'PATCH',
    path: '/api/v1/users/:userId',
    kind: 'contract',
    implemented: true,
    schema: userSchema,
    example: { ...noRequest, params: { userId: DEMO_USER.id }, body: { bio: 'Macro and rates.' } },
    handler: ({ params, body, accessToken }) =>
      updateUser(params.userId ?? '', body, mockCaller(accessToken)),
  },

  // E12: a person's theses, the newest first (specs/profile-track-record). No liveExample: the
  // route takes a userId, and the seed's ids are not known here.
  {
    method: 'GET',
    path: '/api/v1/users/:userId/theses',
    kind: 'contract',
    implemented: true,
    schema: paginatedSchema(thesisSchema),
    example: { ...noRequest, params: { userId: PROFILES[1]!.id } },
    handler: ({ params, query }) => {
      if (!PROFILES.some((each) => each.id === params.userId)) return notFound
      // With today's price and the author's count (P-044, P-045, specs/thesis-identity).
      const theses = thesesBy(params.userId ?? '').map(withIdentity)
      return { status: 200, body: paginate(theses, query.cursor) }
    },
  },

  // E11: a new thesis (specs/thesis-create Â§ 9). No liveExample: it writes.
  {
    method: 'POST',
    path: '/api/v1/theses',
    kind: 'contract',
    implemented: true,
    schema: thesisSchema,
    example: {
      ...noRequest,
      body: {
        userId: DEMO_USER.id,
        communityId: communityBySlug('BTC')!.id,
        assetSymbol: 'BTC',
        claim: 'BTC closes the year above 150K',
        reasoning: 'ETF flows and the halving cycle.',
        conviction: 'HIGH',
        deadline: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
        targetPrice: 150000,
        targetDirection: 'ABOVE',
        disclaimerAccepted: true,
      },
    },
    handler: createMockThesis,
  },

  // P-040 (backend 2026-11-25): the assets with the most theses, for the thesis form's rail
  // (specs/thesis-form-steps).
  {
    method: 'GET',
    path: '/api/v1/theses/top-assets',
    kind: 'contract',
    implemented: true,
    schema: topThesisAssetsSchema,
    example: { ...noRequest, query: { days: '30', limit: '10' } },
    liveExample: { ...noRequest, query: { days: '30', limit: '10' } },
    handler: topThesisAssets,
  },
  // E11: a thesis's page (specs/thesis-detail Â§ 4). `canCancel` is the caller's.
  {
    method: 'GET',
    path: '/api/v1/theses/:id',
    kind: 'contract',
    implemented: true,
    schema: thesisSchema,
    example: { ...noRequest, params: { id: THESES[0]!.id } },
    handler: ({ params, accessToken }) => {
      const thesis = thesisById(params.id ?? '')
      return thesis ? { status: 200, body: asSeenBy(thesis, accessToken) } : notFound
    },
  },
  // E11: its author cancels it while it can (specs/thesis-detail Â§ 7). No liveExample: it writes.
  {
    method: 'PUT',
    path: '/api/v1/theses/:id/cancel',
    kind: 'contract',
    implemented: true,
    schema: thesisSchema,
    example: {
      ...noRequest,
      params: { id: OPEN_THESIS.id },
      body: { userId: OPEN_THESIS.creator!.id, reason: 'Posted it on the wrong asset.' },
      accessToken: OPEN_THESIS_TOKEN,
    },
    handler: cancelMockThesis,
  },
  // E05: a thesis's arguments, one side at a time, with their ads as a post's (specs/thesis-arguments).
  {
    method: 'GET',
    path: '/api/v1/theses/:id/comments',
    kind: 'contract',
    implemented: true,
    schema: commentListSchema,
    example: { ...noRequest, params: { id: THESES[0]!.id }, query: { side: 'PRO' } },
    handler: ({ params, query }) => {
      if (!params.id || !thesisById(params.id)) return notFound
      const side = query.side === 'PRO' || query.side === 'CONTRA' ? query.side : null
      const roots = commentsOf(params.id).filter((each) => !side || each.side === side)
      const items = commentTree(roots, query)
      return { status: 200, body: { items, ads: treeAds(items) } }
    },
  },
  {
    method: 'POST',
    path: '/api/v1/theses/:id/comments',
    kind: 'contract',
    implemented: true,
    schema: createdCommentSchema,
    example: {
      ...noRequest,
      params: { id: THESES[0]!.id },
      body: { userId: DEMO_USER.id, body: 'Flows keep coming.', side: 'PRO' },
    },
    handler: ({ params, body }) => createComment(params.id ?? '', body),
  },
  // E11: the author's updates (specs/thesis-arguments Â§ 5).
  {
    method: 'GET',
    path: '/api/v1/theses/:id/updates',
    kind: 'contract',
    implemented: true,
    schema: thesisUpdateListSchema,
    example: { ...noRequest, params: { id: THESES[0]!.id } },
    handler: listMockThesisUpdates,
  },
  {
    method: 'POST',
    path: '/api/v1/theses/:id/updates',
    kind: 'contract',
    implemented: true,
    schema: thesisUpdateSchema,
    example: {
      ...noRequest,
      params: { id: OTHER_OPEN_THESIS.id },
      body: { userId: OTHER_OPEN_THESIS.creator!.id, body: 'Still holding the target.' },
      accessToken: OTHER_OPEN_TOKEN,
    },
    handler: createMockThesisUpdate,
  },
  // E05: voting a thesis, as a post (specs/thesis-detail TD-16).
  {
    method: 'PUT',
    path: '/api/v1/theses/:id/vote',
    kind: 'contract',
    implemented: true,
    schema: voteResultSchema,
    example: {
      ...noRequest,
      params: { id: THESES[0]!.id },
      body: { userId: DEMO_USER.id, value: 1 },
    },
    handler: voteMockThesis,
  },
  {
    method: 'DELETE',
    path: '/api/v1/theses/:id/vote',
    kind: 'contract',
    implemented: true,
    schema: noContentSchema,
    example: { ...noRequest, params: { id: THESES[0]!.id }, query: { userId: DEMO_USER.id } },
    handler: removeMockThesisVote,
  },
  // E07 (specs/notifications-center, specs/backend-answer-1210): the backend serves them all.
  {
    method: 'GET',
    path: '/api/v1/notifications',
    kind: 'contract',
    implemented: true,
    schema: notificationPageSchema,
    example: noRequest,
    handler: listNotifications,
  },
  {
    method: 'GET',
    path: '/api/v1/notifications/unread-count',
    kind: 'contract',
    implemented: true,
    schema: unreadCountSchema,
    example: noRequest,
    handler: countUnread,
  },
  {
    method: 'PUT',
    path: '/api/v1/notifications/read-all',
    kind: 'contract',
    implemented: true,
    schema: readAllSchema,
    example: { ...noRequest, body: { userId: EXAMPLE_READER }, accessToken: EXAMPLE_READER_TOKEN },
    handler: readAllNotifications,
  },
  {
    method: 'PUT',
    path: '/api/v1/notifications/:id/read',
    kind: 'contract',
    implemented: true,
    schema: notificationSchema,
    example: {
      ...noRequest,
      params: { id: NOTIFICATION_ID },
      body: { userId: EXAMPLE_READER },
      accessToken: EXAMPLE_READER_TOKEN,
    },
    handler: readNotification,
  },
  // E07 § /conversations (MVP-383, in dev since 2026-12-02; specs/direct-messages). They need a
  // session, so no liveExample. The demo's inbox is seeded per account (src/mocks/messages.ts).
  {
    method: 'GET',
    path: '/api/v1/conversations',
    kind: 'contract',
    implemented: true,
    schema: conversationPageSchema,
    example: noRequest,
    handler: listConversations,
  },
  {
    method: 'POST',
    path: '/api/v1/conversations',
    kind: 'contract',
    implemented: true,
    schema: conversationSchema,
    example: {
      ...noRequest,
      body: {
        userId: DEMO_USER.id,
        targetUserId: PROFILES.find((p) => p.username === 'esmev')!.id,
      },
    },
    handler: openConversation,
  },
  {
    method: 'GET',
    path: '/api/v1/conversations/unread-count',
    kind: 'contract',
    implemented: true,
    schema: messagesUnreadSchema,
    example: noRequest,
    handler: countMessagesUnread,
  },
  {
    method: 'GET',
    path: '/api/v1/conversations/requests',
    kind: 'contract',
    implemented: true,
    schema: conversationPageSchema,
    example: noRequest,
    handler: listRequests,
  },
  {
    method: 'POST',
    path: '/api/v1/conversations/:id/accept',
    kind: 'contract',
    implemented: true,
    schema: conversationSchema,
    example: { ...noRequest, params: { id: SEEDED.quantsimula }, body: { userId: DEMO_USER.id } },
    handler: acceptRequest,
  },
  {
    method: 'POST',
    path: '/api/v1/conversations/:id/decline',
    kind: 'contract',
    implemented: true,
    schema: noContentSchema,
    // Another account: the accept example already took the demo's request.
    example: {
      ...noRequest,
      params: { id: SEEDED.quantsimula },
      body: { userId: EXAMPLE_READER },
      accessToken: EXAMPLE_READER_TOKEN,
    },
    handler: declineRequest,
  },
  {
    method: 'GET',
    path: '/api/v1/conversations/:id',
    kind: 'contract',
    implemented: true,
    schema: conversationSchema,
    example: { ...noRequest, params: { id: SEEDED.federico } },
    handler: getConversation,
  },
  {
    method: 'GET',
    path: '/api/v1/conversations/:id/messages',
    kind: 'contract',
    implemented: true,
    schema: directMessagePageSchema,
    example: { ...noRequest, params: { id: SEEDED.federico } },
    handler: listMessages,
  },
  {
    method: 'POST',
    path: '/api/v1/conversations/:id/messages',
    kind: 'contract',
    implemented: true,
    schema: directMessageSchema,
    example: {
      ...noRequest,
      params: { id: SEEDED.maria },
      body: { userId: DEMO_USER.id, body: 'Hello' },
    },
    handler: sendMessage,
  },
  {
    method: 'POST',
    path: '/api/v1/conversations/:id/read',
    kind: 'contract',
    implemented: true,
    schema: noContentSchema,
    example: { ...noRequest, params: { id: SEEDED.federico } },
    handler: readConversation,
  },
  // E01: blocking, mocked for what it does to the messages (specs/direct-messages DM-28).
  {
    method: 'PUT',
    path: '/api/v1/users/:userId/block/:targetUserId',
    kind: 'contract',
    implemented: true,
    schema: z.object({ blocked: z.literal(true) }),
    example: {
      ...noRequest,
      params: {
        userId: DEMO_USER.id,
        targetUserId: PROFILES.find((p) => p.username === 'macropilar')!.id,
      },
    },
    handler: blockUser,
  },
  // P-058 (implemented 2026-12-10, specs/backend-answer-1210): what each account wants to be told.
  {
    method: 'GET',
    path: '/api/v1/users/:userId/notification-preferences',
    kind: 'contract',
    implemented: true,
    schema: notificationPreferencesSchema,
    example: {
      ...noRequest,
      params: { userId: EXAMPLE_READER },
      accessToken: EXAMPLE_READER_TOKEN,
    },
    handler: getNotificationPreferences,
  },
  {
    method: 'PATCH',
    path: '/api/v1/users/:userId/notification-preferences',
    kind: 'contract',
    implemented: true,
    schema: notificationPreferencesSchema,
    example: {
      ...noRequest,
      params: { userId: EXAMPLE_READER },
      body: { type: 'MENTION', inApp: true },
      accessToken: EXAMPLE_READER_TOKEN,
    },
    handler: patchNotificationPreferences,
  },
  // P-046 (proposal): an asset's price history, for a thesis's chart (specs/thesis-chart).
  {
    method: 'GET',
    path: '/api/v1/assets/:symbol/prices',
    kind: 'proposal',
    implemented: false,
    schema: priceHistorySchema,
    example: {
      ...noRequest,
      params: { symbol: 'BTC' },
      query: { from: '2026-10-01T00:00:00.000Z', to: '2026-11-01T00:00:00.000Z' },
    },
    handler: mockAssetPrices,
  },

  // P-043 (backend 2026-11-25): "Do you agree?" on a thesis, yes or no (specs/thesis-agree). No
  // liveExample: it writes.
  {
    method: 'PUT',
    path: '/api/v1/theses/:id/agreement',
    kind: 'contract',
    implemented: true,
    schema: thesisAgreementSchema,
    example: {
      ...noRequest,
      params: { id: OTHER_OPEN_THESIS.id },
      body: { userId: DEMO_USER.id, value: 'NO' },
    },
    handler: answerMockThesis,
  },
  {
    method: 'DELETE',
    path: '/api/v1/theses/:id/agreement',
    kind: 'contract',
    implemented: true,
    schema: thesisAgreementSchema,
    example: {
      ...noRequest,
      params: { id: OTHER_OPEN_THESIS.id },
      query: { userId: DEMO_USER.id },
    },
    handler: unanswerMockThesis,
  },

  // E01, MVP-152 (P-052, backend 2026-11-25): what Suggested shows with a session (users=0, no
  // people) and the onboarding's groups and people for the topics picked (specs/onboarding).
  {
    method: 'GET',
    path: '/api/v1/onboarding/suggestions',
    kind: 'contract',
    implemented: true,
    schema: onboardingSuggestionsSchema,
    example: { ...noRequest, query: { communities: '8', users: '0' } },
    // Asked only with a session; the mock does not check it. Without interests, the saved answers'.
    handler: ({ query, accessToken }) => onboardingSuggestions(query, mockCaller(accessToken)),
  },
  // E01, revision 3 of the onboarding (backend answer 2026-12-23 § 5.3): the three questions, in
  // the page's language. Public. `dev` has examples until the PO writes the real ones.
  {
    method: 'GET',
    path: '/api/v1/onboarding/questions',
    kind: 'contract',
    implemented: true,
    schema: onboardingQuestionsSchema,
    example: { ...noRequest, query: { locale: 'en' } },
    liveExample: { ...noRequest, query: { locale: 'en' } },
    handler: ({ query }) => ({
      status: 200,
      body: { items: mockOnboardingQuestions(query.locale) },
    }),
  },
  // E01 (§ 5.3): the answers, replacing the saved ones; the topics they suggest.
  {
    method: 'PUT',
    path: '/api/v1/users/:userId/onboarding-answers',
    kind: 'contract',
    implemented: true,
    schema: onboardingAnswersResponseSchema,
    example: {
      ...noRequest,
      params: { userId: DEMO_USER.id },
      body: { answers: [{ questionId: question(2), optionId: option(4) }] },
    },
    handler: ({ params, body, accessToken }) =>
      saveMockOnboardingAnswers(params.userId ?? '', body, mockCaller(accessToken)),
  },
  // E01, the investor quiz (backend answer 2026-12-23 § 5.6, specs/investor-quiz): the content, in
  // the page's language. Public. `dev` has examples until the PO writes the real ones.
  {
    method: 'GET',
    path: '/api/v1/quiz',
    kind: 'contract',
    implemented: true,
    schema: quizContentSchema,
    example: { ...noRequest, query: { locale: 'en' } },
    liveExample: { ...noRequest, query: { locale: 'en' } },
    handler: ({ query }) => ({ status: 200, body: mockQuizContent(query.locale) }),
  },
  // P-075 (proposal, specs/investor-quiz QZ-22): how many finished and who comes out most. Public.
  {
    method: 'GET',
    path: '/api/v1/quiz/stats',
    kind: 'proposal',
    implemented: false,
    schema: quizStatsSchema,
    example: noRequest,
    handler: () => mockQuizStats(),
  },
  // E01 (§ 5.6): what the person has answered, the preview and the result.
  {
    method: 'GET',
    path: '/api/v1/users/:userId/quiz',
    kind: 'contract',
    implemented: true,
    schema: quizProgressSchema,
    example: { ...noRequest, params: { userId: DEMO_USER.id } },
    handler: ({ params, accessToken }) =>
      mockQuizProgress(params.userId ?? '', mockCaller(accessToken)),
  },
  // E01 (§ 5.6): adds or changes answers, keeps the rest.
  {
    method: 'PUT',
    path: '/api/v1/users/:userId/quiz',
    kind: 'contract',
    implemented: true,
    schema: quizProgressSchema,
    example: {
      ...noRequest,
      params: { userId: DEMO_USER.id },
      body: { answers: [{ questionId: quizQuestionId(1), optionId: quizOptionId(1, 4) }] },
    },
    handler: ({ params, body, accessToken }) =>
      saveMockQuizAnswers(params.userId ?? '', body, mockCaller(accessToken)),
  },
  // E01 (§ 5.6): starts again.
  {
    method: 'DELETE',
    path: '/api/v1/users/:userId/quiz',
    kind: 'contract',
    implemented: true,
    schema: noContentSchema,
    example: { ...noRequest, params: { userId: DEMO_USER.id } },
    handler: ({ params, accessToken }) =>
      resetMockQuiz(params.userId ?? '', mockCaller(accessToken)),
  },
  // E01 (§ 5.2): what the provider gave, to fill the first step.
  {
    method: 'GET',
    path: '/api/v1/users/:userId/signup-prefill',
    kind: 'contract',
    implemented: true,
    schema: signupPrefillSchema,
    example: { ...noRequest, params: { userId: DEMO_USER.id } },
    handler: ({ params, accessToken }) => {
      const caller = mockCaller(accessToken)
      return mockSignupPrefill(params.userId ?? '', caller, emailOf(caller))
    },
  },
  // E01 (§ 5.4): the User; for the owner, their interests and saved name, and P-074.
  {
    method: 'GET',
    path: '/api/v1/users/:userId',
    kind: 'contract',
    implemented: true,
    schema: userSchema,
    example: { ...noRequest, params: { userId: DEMO_USER.id }, query: { locale: 'en' } },
    handler: ({ params, query, accessToken }) =>
      mockUser(params.userId ?? '', mockCaller(accessToken), query.locale),
  },
  // E01, MVP-152 (backend 2026-10-22, specs/onboarding): the topics to pick. Public.
  {
    method: 'GET',
    path: '/api/v1/interests',
    kind: 'contract',
    implemented: true,
    schema: interestsSchema,
    // The names in the page's language (P-065, specs/backend-answer-1215).
    example: { ...noRequest, query: { locale: 'en' } },
    liveExample: { ...noRequest, query: { locale: 'en' } },
    handler: ({ query }) => ({ status: 200, body: { items: mockInterests(query.locale) } }),
  },

  // E02
  {
    method: 'GET',
    path: '/api/v1/communities',
    kind: 'contract',
    implemented: true,
    schema: paginatedSchema(communitySchema),
    example: { ...noRequest, query: { search: 'de' } },
    handler: ({ query }) => {
      const search = query.search?.toLowerCase()
      // ?mine=true: only the viewer's communities (requires a session; with mocks, the demo user).
      const mine = query.mine === 'true'
      // Several types, separated by commas (P-051); an unknown one matches nothing.
      const types = query.type?.split(',')
      // As the backend: the viewer's memberships include the channels of whom it follows, and
      // its favorites come first (specs/favorites).
      const followed = mine
        ? PERSONAL_CHANNELS.filter((each) => each.viewerMembership === 'MEMBER')
        : []
      const filtered = [...COMMUNITIES, ...followed]
        .filter(
          (each) =>
            (each.type !== 'PERSONAL_CHANNEL' || mine) &&
            (!mine || each.viewerMembership !== null) &&
            (!types || types.includes(each.type)) &&
            (!search ||
              each.name.toLowerCase().includes(search) ||
              each.slug.toLowerCase().includes(search)),
        )
        .sort(
          (a, b) =>
            (mine
              ? Number(b.viewerIsFavorite === true) - Number(a.viewerIsFavorite === true)
              : 0) ||
            b.memberCount - a.memberCount ||
            // sort=members (P-052): ties by id, as the backend.
            a.id.localeCompare(b.id),
        )
      // P-016 (backend, 2026-10-13): each with its main post.
      return { status: 200, body: paginate(filtered.map(withTopPost), query.cursor) }
    },
  },
  {
    method: 'GET',
    path: '/api/v1/communities/:slug',
    kind: 'contract',
    implemented: true,
    schema: communitySchema,
    example: { ...noRequest, params: { slug: 'BTC' } },
    handler: ({ params }) => {
      const community = params.slug ? communityBySlug(params.slug) : undefined
      return community ? { status: 200, body: withTopPost(community) } : notFound
    },
  },
  // Create a group, then save its images (specs/community-create).
  {
    method: 'POST',
    path: '/api/v1/communities',
    kind: 'contract',
    implemented: true,
    schema: communitySchema,
    example: {
      ...noRequest,
      body: { userId: DEMO_USER.id, slug: 'options-flow', name: 'Options Flow' },
    },
    handler: ({ body, accessToken }) => createCommunity(body, mockCaller(accessToken)),
  },
  {
    method: 'PATCH',
    path: '/api/v1/communities/:slug',
    kind: 'contract',
    implemented: true,
    schema: communitySchema,
    example: {
      ...noRequest,
      params: { slug: 'trading-on-chain' },
      body: { userId: DEMO_USER.id, bannerUrl: null },
    },
    handler: ({ params, body, accessToken }) =>
      updateCommunity(params.slug ?? '', body, mockCaller(accessToken)),
  },

  // E04
  {
    method: 'GET',
    path: '/api/v1/feed/explore',
    kind: 'contract',
    implemented: true,
    schema: feedPageSchema,
    example: noRequest,
    // The feed the Home asks for: checks Post and Poll (community, commentCount), reason and
    // requestId on the real API.
    liveExample: { ...noRequest, query: { kind: 'POST,POLL,THOUGHT,THESIS' } },
    handler: ({ query, accessToken }) => {
      // Backend dev: an unknown community answers an empty page, not a 404.
      if (query.community && !communityBySlug(query.community)) {
        return { status: 200, body: { items: [], nextCursor: null, requestId: null } }
      }
      const community = query.community ? communityBySlug(query.community) : undefined
      // A community's feed has no reason: only the Home's Explore says why (specs/explore-v1).
      const items = community
        ? feedWithTheses(accessToken, community.id)
            .filter((item) => item.content.communityId === community.id)
            .map((item) => ({
              ...item,
              reason: null,
            }))
        : feedWithTheses(accessToken).map(withReason)
      return {
        status: 200,
        body: feedPage(community ? 2 : 1, byKind(items, query.kind), query.cursor, !community),
      }
    },
  },
  {
    method: 'GET',
    path: '/api/v1/feed/following',
    kind: 'contract',
    implemented: true,
    schema: feedPageSchema,
    example: noRequest,
    // With mocks the viewer is always the demo user (src/lib/session.ts).
    handler: ({ query, accessToken }) => {
      const items = feedWithTheses(accessToken)
        .filter((item) => MEMBER_OF.has(item.content.communityId))
        .map((item) => ({
          ...item,
          reason: null,
        }))
      return { status: 200, body: feedPage(3, byKind(items, query.kind), query.cursor, true) }
    },
  },
  {
    method: 'POST',
    path: '/api/v1/feed/impressions',
    kind: 'contract',
    implemented: true,
    schema: noContentSchema,
    example: {
      ...noRequest,
      body: {
        userId: DEMO_USER.id,
        requestId: requestIdOf(1, undefined),
        events: [{ contentId: POSTS[0]!.id, type: 'SEEN', dwellMs: 1200 }],
      },
    },
    // Auth is optional; what does not belong to the requestId is ignored without an error.
    handler: ({ body }) =>
      impressionsRequestSchema.safeParse(body).success ? { status: 204 } : validationError,
  },

  // E03 (entities on reads: proposal P-001)
  {
    method: 'POST',
    path: '/api/v1/posts',
    kind: 'contract',
    implemented: true,
    schema: postSchema,
    example: {
      ...noRequest,
      body: {
        userId: DEMO_USER.id,
        communityId: COMMUNITIES.find((each) => each.slug === 'defi')!.id,
        type: 'TEXT',
        title: 'Stablecoin yields are back above 8%',
        body: 'Where are they coming from? Lending demand, mostly.',
      },
    },
    handler: ({ body }) => createPost(body),
  },
  // P-013 (backend 2026-10-13): where to put a post image. With every route mocked nothing is
  // sent (post-image-upload): the URL is a placeholder and the image, the fixture.
  {
    method: 'POST',
    path: '/api/v1/uploads/post-image',
    kind: 'contract',
    implemented: true,
    schema: postImageUploadSchema,
    example: {
      ...noRequest,
      body: { userId: DEMO_USER.id, contentType: 'image/webp', size: 120_000 },
    },
    handler: ({ body }) => signPostImageUpload(body),
  },
  // P-021 (backend, 2026-10-20): where to put a profile photo or banner.
  {
    method: 'POST',
    path: '/api/v1/uploads/avatar',
    kind: 'contract',
    implemented: true,
    schema: profileImageUploadSchema,
    example: {
      ...noRequest,
      body: { userId: DEMO_USER.id, contentType: 'image/webp', size: 40_000 },
    },
    handler: ({ body, accessToken }) =>
      signProfileImageUpload('avatar', body, mockCaller(accessToken)),
  },
  {
    method: 'POST',
    path: '/api/v1/uploads/profile-banner',
    kind: 'contract',
    implemented: true,
    schema: profileImageUploadSchema,
    example: {
      ...noRequest,
      body: { userId: DEMO_USER.id, contentType: 'image/webp', size: 120_000 },
    },
    handler: ({ body }) => signProfileImageUpload('banner', body),
  },
  {
    method: 'GET',
    path: '/api/v1/posts/:id',
    kind: 'contract',
    implemented: true,
    schema: postSchema,
    example: { ...noRequest, params: { id: POSTS[0]!.id } },
    handler: ({ params }) => {
      const post = params.id ? findPost(params.id) : undefined
      return post ? { status: 200, body: post } : notFound
    },
  },
  // specs/poll-create PL-16: the example's poll goes into this process's memory, as a real one.
  {
    method: 'POST',
    path: '/api/v1/polls',
    kind: 'contract',
    implemented: true,
    schema: pollSchema,
    example: {
      ...noRequest,
      body: {
        userId: DEMO_USER.id,
        communityId: COMMUNITIES.find((each) => each.slug === 'macro')!.id,
        question: 'Does the Fed cut again in March?',
        description: 'Inflation keeps cooling. What does #macro think?',
        options: [{ label: 'Yes, 25 bps' }, { label: 'No change' }],
        closesAt: '2099-01-01T00:00:00.000Z',
        allowVoteChange: false,
        resultsVisibility: 'ON_VOTE',
      },
    },
    handler: ({ body, accessToken }) => createPoll(body, mockCaller(accessToken)),
  },
  {
    method: 'GET',
    path: '/api/v1/polls/:id',
    kind: 'contract',
    implemented: true,
    schema: pollSchema,
    example: { ...noRequest, params: { id: POLLS[0]!.id } },
    handler: ({ params }) => {
      const poll = params.id ? pollById(params.id) : undefined
      return poll ? { status: 200, body: poll } : notFound
    },
  },

  // E05: votes (stateless, see votes.ts)
  {
    method: 'PUT',
    path: '/api/v1/posts/:id/vote',
    kind: 'contract',
    implemented: true,
    schema: voteResultSchema,
    example: {
      ...noRequest,
      params: { id: POSTS[1]!.id },
      body: { userId: DEMO_USER.id, value: 1 },
    },
    handler: ({ params, body }) => votePost(params.id ?? '', body),
  },
  {
    method: 'DELETE',
    path: '/api/v1/posts/:id/vote',
    kind: 'contract',
    implemented: true,
    schema: noContentSchema,
    example: { ...noRequest, params: { id: POSTS[0]!.id }, query: { userId: DEMO_USER.id } },
    handler: ({ params, query }) => removePostVote(params.id ?? '', query.userId),
  },
  {
    method: 'PUT',
    path: '/api/v1/polls/:id/vote',
    kind: 'contract',
    implemented: true,
    schema: pollSchema,
    example: {
      ...noRequest,
      params: { id: POLLS[1]!.id },
      body: { userId: DEMO_USER.id, optionId: POLLS[1]!.options[1]!.id },
    },
    handler: ({ params, body }) => votePoll(params.id ?? '', body),
  },
  {
    method: 'GET',
    path: '/api/v1/communities/:slug/members',
    kind: 'contract',
    implemented: true,
    schema: paginatedSchema(communityMemberSchema),
    example: { ...noRequest, params: { slug: 'defi' } },
    // Public; a slug that does not exist is an empty list, as the backend (specs/community-members).
    handler: ({ params, query }) => ({
      status: 200,
      body: paginate(membersOf(params.slug ?? ''), query.cursor),
    }),
  },
  {
    method: 'PUT',
    path: '/api/v1/communities/:slug/members/:userId',
    kind: 'contract',
    implemented: true,
    schema: joinResponseSchema,
    example: {
      ...noRequest,
      params: { slug: 'defi', userId: DEMO_USER.id },
      body: { userId: DEMO_USER.id },
    },
    handler: ({ params, body }) => joinCommunity(params.slug ?? '', params.userId ?? '', body),
  },
  {
    method: 'DELETE',
    path: '/api/v1/communities/:slug/members/:userId',
    kind: 'contract',
    implemented: true,
    schema: noContentSchema,
    example: {
      ...noRequest,
      params: { slug: 'defi', userId: DEMO_USER.id },
      query: { userId: DEMO_USER.id },
    },
    handler: ({ params, query }) =>
      leaveCommunity(params.slug ?? '', params.userId ?? '', query.userId),
  },
  {
    method: 'PUT',
    path: '/api/v1/communities/:slug/favorite',
    kind: 'contract',
    implemented: true,
    schema: favoriteResponseSchema,
    example: { ...noRequest, params: { slug: 'defi' }, body: { userId: DEMO_USER.id } },
    handler: ({ params, body }) => addFavorite(params.slug ?? '', body),
  },
  {
    method: 'DELETE',
    path: '/api/v1/communities/:slug/favorite',
    kind: 'contract',
    implemented: true,
    schema: noContentSchema,
    example: { ...noRequest, params: { slug: 'defi' }, query: { userId: DEMO_USER.id } },
    handler: ({ params, query }) => removeFavorite(params.slug ?? '', query.userId),
  },

  // E05: comments
  {
    // P-014 (backend, 2026-10-13): searching, a flat list. With API_MOCKS=missing it goes to the
    // backend; mocked, only the fixtures' comments are found.
    method: 'GET',
    path: '/api/v1/posts/:id/comments',
    kind: 'contract',
    implemented: true,
    when: (query) => query.q !== undefined,
    schema: commentListSchema,
    example: { ...noRequest, params: { id: POSTS[2]!.id }, query: { q: 'eth' } },
    handler: ({ params, query }) => {
      const q = (query.q ?? '').trim()
      if (q.length < 2 || q.length > 100) return validationError
      const items = params.id && findPost(params.id) ? searchComments(commentsOf(params.id), q) : []
      return { status: 200, body: { items } }
    },
  },
  {
    method: 'GET',
    path: '/api/v1/posts/:id/comments',
    kind: 'contract',
    implemented: true,
    schema: commentListSchema,
    example: {
      ...noRequest,
      params: { id: POSTS[0]!.id },
      query: { limit: '3', replies: 'false' },
    },
    handler: ({ params, query }) => {
      if (!params.id || !findPost(params.id)) return notFound
      const items = commentTree(commentsOf(params.id), query)
      // The whole tree carries its ads; a card's preview (?limit) does not.
      return { status: 200, body: query.limit ? { items } : { items, ads: treeAds(items) } }
    },
  },
  {
    method: 'POST',
    path: '/api/v1/posts/:id/comments',
    kind: 'contract',
    implemented: true,
    schema: createdCommentSchema,
    example: {
      ...noRequest,
      params: { id: POSTS[0]!.id },
      body: { userId: DEMO_USER.id, body: 'Agree, the flows say so.' },
    },
    handler: ({ params, body }) => createComment(params.id ?? '', body),
  },
  {
    method: 'POST',
    path: '/api/v1/polls/:id/comments',
    kind: 'contract',
    implemented: true,
    schema: createdCommentSchema,
    example: {
      ...noRequest,
      params: { id: POLLS[0]!.id },
      body: { userId: DEMO_USER.id, body: 'I voted the middle one.' },
    },
    handler: ({ params, body }) => createComment(params.id ?? '', body),
  },
  {
    method: 'PUT',
    path: '/api/v1/comments/:id/vote',
    kind: 'contract',
    implemented: true,
    schema: voteResultSchema,
    example: {
      ...noRequest,
      params: { id: COMMENTS_BY_CONTENT[POSTS[0]!.id]![0]!.id },
      body: { userId: DEMO_USER.id, value: 1 },
    },
    handler: ({ params, body }) => voteComment(params.id ?? '', body),
  },
  {
    method: 'DELETE',
    path: '/api/v1/comments/:id/vote',
    kind: 'contract',
    implemented: true,
    schema: noContentSchema,
    example: {
      ...noRequest,
      params: { id: COMMENTS_BY_CONTENT[POSTS[0]!.id]![0]!.id },
      query: { userId: DEMO_USER.id },
    },
    handler: ({ params, query }) => removeCommentVote(params.id ?? '', query.userId),
  },
  {
    // A poll's comments searched, as a post's (P-014; specs/poll-create PL-17, to check against dev
    // in T16): a flat list.
    method: 'GET',
    path: '/api/v1/polls/:id/comments',
    kind: 'contract',
    implemented: true,
    when: (query) => query.q !== undefined,
    schema: commentListSchema,
    example: { ...noRequest, params: { id: POLLS[0]!.id }, query: { q: 'vote' } },
    handler: ({ params, query }) => {
      const q = (query.q ?? '').trim()
      if (q.length < 2 || q.length > 100) return validationError
      const items = params.id && pollById(params.id) ? searchComments(commentsOf(params.id), q) : []
      return { status: 200, body: { items } }
    },
  },
  {
    method: 'GET',
    path: '/api/v1/polls/:id/comments',
    kind: 'contract',
    implemented: true,
    schema: commentListSchema,
    example: {
      ...noRequest,
      params: { id: POLLS[0]!.id },
      query: { limit: '3', replies: 'false' },
    },
    // With the ones written in the mocks too, as a post's: a new comment shows on its page.
    handler: ({ params, query }) =>
      params.id && pollById(params.id)
        ? { status: 200, body: { items: commentTree(commentsOf(params.id), query) } }
        : notFound,
  },

  // E04: search (MVP-193; specs/search, and @ in mentions, specs/mention-autocomplete). Private
  // profiles never show. The order and the windows are the backend's (src/mocks/search.ts).
  {
    method: 'GET',
    path: '/api/v1/search',
    kind: 'contract',
    implemented: true,
    schema: searchResultSchema,
    example: { ...noRequest, query: { q: 'btc' } },
    // The preview with its four lists, against the real API (`pnpm api:smoke` also asks for
    // `type=content&asset=` with a real asset id).
    liveExample: { ...noRequest, query: { q: 'btc' } },
    handler: ({ query, accessToken }) => ({
      status: 200,
      body: mockSearch(
        query,
        byKind(feedWithTheses(accessToken), query.type === 'content' ? query.kind : undefined),
      ),
    }),
  },
  // E14: the catalog and autocomplete of $ (specs/mention-autocomplete). In the backend's dev,
  // without a cursor.
  {
    method: 'GET',
    path: '/api/v1/assets',
    kind: 'contract',
    implemented: true,
    schema: assetCatalogSchema,
    example: { ...noRequest, query: { q: 'b' } },
    liveExample: { ...noRequest, query: { q: 'b' } },
    handler: ({ query }) => {
      // P-053 (backend 2026-11-25): these assets, in the order asked; one that does not exist is
      // not there. Up to 50; never with q.
      if (query.symbols !== undefined) {
        const symbols = query.symbols.split(',').filter(Boolean)
        if (query.q !== undefined || symbols.length > 50) return invalid
        const found = symbols.flatMap((symbol) => assetBySymbol(symbol) ?? [])
        return { status: 200, body: { items: found, nextCursor: null } }
      }
      const q = query.q?.toLowerCase() ?? ''
      const matches = ASSETS.filter(
        (each) => each.symbol.toLowerCase().includes(q) || each.name.toLowerCase().includes(q),
      )
      return { status: 200, body: paginate(matches, query.cursor) }
    },
  },
  {
    method: 'GET',
    path: '/api/v1/assets/:symbol',
    kind: 'contract',
    // In the backend's dev since 2026-10-13, with the 100 assets of the catalog.
    implemented: true,
    schema: assetPageSchema,
    example: { ...noRequest, params: { symbol: 'BTC' } },
    handler: ({ params }) => {
      const asset = params.symbol ? assetBySymbol(params.symbol) : undefined
      if (!asset) return notFound
      const community = COMMUNITIES.find((each) => each.assetId === asset.id)
      return {
        status: 200,
        body: {
          ...asset,
          openTheses: [],
          linkedCommunity: community
            ? { id: community.id, slug: community.slug, name: community.name }
            : null,
        },
      }
    },
  },
]

/**
 * The page of a real feed with its proposals on top: the ads (P-031) and, in the Home, the glossary
 * terms (P-032). Its items are left as they came: the client validates them afterwards.
 */
function extendFeed(response: MockResponse, home: boolean): MockResponse {
  const body = response.body
  if (response.status !== 200 || typeof body !== 'object' || body === null) return response
  if (!('items' in body) || !Array.isArray(body.items)) return response
  const withAds = withFeedAds(body.items)
  return { ...response, body: { ...body, items: home ? withGlossary(withAds) : withAds } }
}

/**
 * Proposals on top of implemented endpoints, with API_MOCKS=missing: the backend answers and these
 * add what it does not send yet (the ads of feeds and of a post's comments) (api-integration.md Â§ Mocks), so the ads and the glossary show
 * with real data in development and in develop (specs/glossary GL-07). With every route mocked the
 * handlers above already add them.
 */
export const MOCK_EXTENSIONS: readonly MockExtension[] = [
  {
    // Juan and MegasCapitalis as founders (specs/founder-badge): the backend does not mark them yet.
    method: 'GET',
    path: '/api/v1/profiles/:identifier',
    extend: withFounder,
  },
  {
    method: 'GET',
    path: '/api/v1/feed/explore',
    extend: (response, context) => extendFeed(response, !context.query.community),
  },
  {
    method: 'GET',
    path: '/api/v1/feed/following',
    extend: (response) => extendFeed(response, true),
  },
  {
    method: 'GET',
    path: '/api/v1/users/:userId/content',
    extend: (response) => extendFeed(response, false),
  },
  {
    // A post's whole tree carries its ads (P-031, specs/ads AD-04); a search (?q) or a card's
    // preview (?limit) does not.
    method: 'GET',
    path: '/api/v1/posts/:id/comments',
    extend: withTreeAds,
  },
  {
    // A thesis's arguments too, each side its own, as a post's (P-039, specs/thesis-arguments Q5):
    // the backend does not send them yet.
    method: 'GET',
    path: '/api/v1/theses/:id/comments',
    extend: withTreeAds,
  },
]

/** The ads of a whole comment tree from the backend, where they would go (P-031). */
function withTreeAds(response: MockResponse, { query }: Pick<MockContext, 'query'>): MockResponse {
  const body = response.body
  if (query.q !== undefined || query.limit !== undefined || response.status !== 200) {
    return response
  }
  if (typeof body !== 'object' || body === null || !('items' in body)) return response
  if (!Array.isArray(body.items)) return response
  return { ...response, body: { ...body, ads: treeAds(body.items) } }
}
