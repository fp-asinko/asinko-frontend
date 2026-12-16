import { getTranslations } from 'next-intl/server'
import { Suspense } from 'react'
import { Skeleton } from '@/components/ui/skeleton'
import { getCommentTree, searchComments } from '../lib/comments-api'
import { FeedAd } from './feed-ad'
import type { CommentsQuery } from '../schemas/comments-query.schema'
import { CommentComposer } from './comment-composer'
import { CommentSearchResults } from './comment-search-results'
import { CommentTree } from './comment-tree'
import { CommentsSearch } from './comments-search'
import { CommentsSort } from './comments-sort'
import { CloudOffIcon, MessageCircleIcon } from 'lucide-react'
import { EmptyState } from '@/components/organisms/empty-state'
import { COMMENT_BOX } from './comment-box'
import { FocusButton } from '@/components/molecules/focus-button'
import { useTranslations } from 'next-intl'

/** The live region of the section: stays while the list changes, so a search is announced. */
const ANNOUNCER = 'comments-announcer'

/** What the section comments: a post or a poll (specs/poll-create PL-17); a thesis has its sides. */
type Target = { kind: 'post' | 'poll'; id: string }

/**
 * The comments section of a post's or a poll's page (PC-14, PC-15; specs/poll-create PL-17): the
 * heading, the box, the order and the search show at once; the list streams in its own Suspense,
 * a new one for each order or search (specs/post-detail-refresh PD-03 to PD-06). A deleted post
 * keeps its comments but takes no new ones.
 */
export async function PostComments({
  target,
  path,
  count,
  closed,
  query,
}: {
  target: Target
  /** The page, without order nor search. */
  path: string
  count: number
  closed: boolean
  query: CommentsQuery
}) {
  const t = await getTranslations('postDetail')
  return (
    <>
      {/* The ad under the post, below its actions and before its comments, where the backend puts
          it (specs/ads AD-04, PO 2026-10-26). A search has none (AD-05). */}
      {!query.q && (
        <Suspense key={query.sort} fallback={null}>
          <div className="arrive">
            <PostAd target={target} sort={query.sort} />
          </div>
        </Suspense>
      )}
      <section
        id="comments"
        aria-labelledby="comments-title"
        className="flex flex-col gap-5 border-t px-4 pt-5 pb-10 md:px-0"
      >
        <h2 id="comments-title" className="type-ui font-bold">
          {t('title', { count })}
        </h2>
        {!closed && <CommentComposer target={target} />}
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
          {!query.q && <CommentsSort current={query.sort} />}
          <CommentsSearch query={query.q} />
        </div>
        <p id={ANNOUNCER} role="status" className="sr-only" />
        <Suspense key={`${query.sort}:${query.q ?? ''}`} fallback={<CommentsSkeleton />}>
          <div className="arrive">
            {query.q ? (
              <SearchedComments target={target} q={query.q} allHref={path} />
            ) : (
              <LoadedComments target={target} sort={query.sort} closed={closed} />
            )}
          </div>
        </Suspense>
      </section>
    </>
  )
}

/** The post's own ad, as in a feed: the width of the column. Nothing if it fails or none came. */
async function PostAd({ target, sort }: { target: Target; sort: CommentsQuery['sort'] }) {
  const result = await getCommentTree(target, sort)
  if (!result.ok || !result.data.postAd) return null
  return (
    <div className="border-t">
      <FeedAd ad={result.data.postAd} />
    </div>
  )
}

/**
 * A secondary section: if the comments fail, the post stays and says so here. The ads come with
 * them, at once; if they fail, the comments show without ads (PD-09).
 */
async function LoadedComments({
  target,
  sort,
  closed,
}: {
  target: Target
  sort: CommentsQuery['sort']
  /** A deleted post has no comment box: nothing to invite to. */
  closed: boolean
}) {
  const t = await getTranslations('postDetail')
  const result = await getCommentTree(target, sort)
  if (!result.ok) return <Failed />
  const { comments } = result.data
  return (
    <>
      {comments.length === 0 && (
        <EmptyState
          icon={<MessageCircleIcon />}
          title={t('empty')}
          description={t('emptyBody')}
          // Into the comment box, which opens on focus (PD-02).
          action={
            closed ? undefined : <FocusButton target={COMMENT_BOX}>{t('emptyAction')}</FocusButton>
          }
        />
      )}
      <CommentTree target={target} comments={comments} />
    </>
  )
}

async function SearchedComments({
  target,
  q,
  allHref,
}: {
  target: Target
  q: string
  allHref: string
}) {
  const result = await searchComments(target, q)
  if (!result.ok) return <Failed />
  return (
    <CommentSearchResults
      query={q}
      comments={result.data}
      allHref={allHref}
      announcer={ANNOUNCER}
    />
  )
}

function Failed() {
  const t = useTranslations('postDetail')
  return (
    <div role="status">
      <EmptyState
        icon={<CloudOffIcon />}
        title={t('errorTitle')}
        description={t('errorBody')}
        size="section"
      />
    </div>
  )
}

function CommentsSkeleton() {
  return (
    <div className="flex flex-col gap-4" aria-hidden>
      {[0, 1, 2].map((row) => (
        <div key={row} className="flex gap-2.5">
          <Skeleton className="size-5 rounded-full" />
          <div className="flex flex-1 flex-col gap-1.5">
            <Skeleton className="h-3 w-32" />
            <Skeleton className="h-3.5 w-full" />
          </div>
        </div>
      ))}
    </div>
  )
}
