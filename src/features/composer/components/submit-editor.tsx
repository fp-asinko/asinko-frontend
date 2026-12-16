'use client'

import dynamic from 'next/dynamic'
import { arriving } from '@/components/molecules/arriving'
import { useLocale } from 'next-intl'
import { useRef, useState, type RefObject } from 'react'
import type { Locale } from '@/i18n/routing'
import { useRouter } from '@/i18n/navigation'
import { submitPath, type SubmitType } from '@/i18n/submit-path'
import { communityPath } from '@/lib/communities/paths'
import type { CommunityOption, SavedDraft, SuggestedAssets } from '../composer.types'
import { discardDraft } from '../hooks/use-local-draft'
import { DiscardDialog } from './discard-dialog'
import type { PreviewAction } from './body-tabs'
import type { CreateFormat } from './format-tabs'
import { PostEditor } from './post-editor'
import type { ThesisAuthor } from './thesis-confirm'
import { EditorSkeleton, PollEditorSkeleton } from './submit-editor-skeleton'

// The thesis editor, at the first time its tab is chosen (specs/thesis-create TC-19).
const ThesisEditor = dynamic(
  () => import('./thesis-editor').then((mod) => arriving(mod.ThesisEditor)),
  {
    ssr: false,
    loading: EditorSkeleton,
  },
)
// The poll editor, the same way (specs/poll-create § 2).
const PollEditor = dynamic(() => import('./poll-editor').then((mod) => arriving(mod.PollEditor)), {
  ssr: false,
  loading: PollEditorSkeleton,
})

/** A handle's slug: $BTC is BTC and #macro is macro. */
const slugOf = (handle: string) => handle.slice(1)

type PostFormat = Exclude<CreateFormat, 'THESIS' | 'POLL'>
/** Which editor is shown: the post's, the thesis's or the poll's. */
type Editor = 'post' | 'thesis' | 'poll'

const editorOf = (type: CreateFormat): Editor =>
  type === 'THESIS' ? 'thesis' : type === 'POLL' ? 'poll' : 'post'

/**
 * The editors on their page (specs/submit-page SU-03 to SU-05, specs/thesis-create § 2): the
 * post's and, from its tab, the thesis's. Both stay mounted once opened, the other one hidden:
 * switching loses nothing, and each keeps its own place: the post's community and related ones,
 * the thesis's community (SU-13). Another community, other related ones (specs/related-aside)
 * or the format go into the URL (the page and its right column follow the open tab's, the forms
 * keep what is written); Cancel with something written asks first and, if confirmed, also drops the drafts;
 * publishing goes to the new post, or to the author's theses.
 */
export function SubmitEditor({
  type,
  community,
  storageKey,
  thesisStorageKey = null,
  related = [],
  suggested,
  preview,
  author,
}: {
  /** Who publishes: the thesis's confirmation shows it as its card's header (TC-11). */
  author?: ThesisAuthor
  /** The preview's Server Action (specs/submit-tools ST-01). */
  preview?: PreviewAction
  type: CreateFormat
  community: CommunityOption | null
  storageKey: string | null
  /** Where the thesis draft is kept (thesisDraftKey). */
  thesisStorageKey?: string | null
  /** The related ones of the URL, as handles (specs/related-aside RA-04). */
  related?: string[]
  /** The assets beside the thesis's search: the viewer's interests, then the popular (FS-04). */
  suggested?: SuggestedAssets
}) {
  const router = useRouter()
  const locale = useLocale() as Locale
  const [shown, setShown] = useState<Editor>(editorOf(type))
  const thesis = shown === 'thesis'
  const poll = shown === 'poll'
  // Mounted at the first visit to its tab, and kept.
  const [thesisOpened, setThesisOpened] = useState(type === 'THESIS')
  const [pollOpened, setPollOpened] = useState(type === 'POLL')
  // The URL carries all three: changing one keeps the others (RA-04).
  const where = useRef<{
    community: string | null
    related: string[]
    type: SubmitType | undefined
  }>({
    community: community?.slug ?? null,
    related: related.map(slugOf),
    type: type === 'TEXT' ? undefined : (type.toLowerCase() as SubmitType),
  })
  // Each tab its own place (SU-13): the URL shows the open one's. The thesis starts clean, with
  // only an asset of the URL (TC-02), unless the page was opened on it.
  const thesisCommunity = type === 'THESIS' || community?.handle.startsWith('$') ? community : null
  const pollCommunity = community
  const places = useRef({
    post: { community: community?.slug ?? null, related: related.map(slugOf) },
    thesis: { community: thesisCommunity?.slug ?? null },
    // A poll goes to a group or the own channel, as a post (PL-02): not an asset of the URL alone.
    poll: { community: pollCommunity?.slug ?? null },
  })
  function follow(next: Partial<typeof where.current>) {
    where.current = { ...where.current, ...next }
    router.replace(submitPath(locale, where.current), { scroll: false })
  }
  const postWritten = useRef<(() => boolean) | null>(null)
  const thesisWritten = useRef<(() => boolean) | null>(null)
  const pollWritten = useRef<(() => boolean) | null>(null)
  const [discarding, setDiscarding] = useState(false)

  const postBox = useRef<HTMLDivElement>(null)
  const thesisBox = useRef<HTMLDivElement>(null)
  const pollBox = useRef<HTMLDivElement>(null)
  // The format asked from the thesis's tabs: the post's editor takes it (each ask is new).
  const [postFormat, setPostFormat] = useState<{ format: PostFormat } | null>(null)
  // A draft chosen in one editor's list that belongs to the other (specs/thesis-drafts TD-03).
  const [postDraft, setPostDraft] = useState<{ draft: SavedDraft } | null>(null)
  const [thesisDraft, setThesisDraft] = useState<{ draft: SavedDraft } | null>(null)

  /** The focus follows the swap to the chosen tab of the editor now shown (WCAG 2.4.3). */
  function focusTab(box: RefObject<HTMLDivElement | null>) {
    requestAnimationFrame(() =>
      box.current?.querySelector<HTMLElement>('[role="tab"][aria-selected="true"]')?.focus(),
    )
  }
  function showThesis() {
    setShown('thesis')
    setThesisOpened(true)
    follow({ type: 'thesis', ...places.current.thesis, related: [] })
    focusTab(thesisBox)
  }
  function showPoll() {
    setShown('poll')
    setPollOpened(true)
    follow({ type: 'poll', ...places.current.poll, related: [] })
    // The first time, the editor arrives later and takes the focus to its question itself: moving
    // it here too raced with that, the winner the one that came last (specs/poll-create).
    if (pollOpened) focusTab(pollBox)
  }
  /** Another format asked from the thesis's or the poll's tabs. */
  function showFormat(format: Exclude<CreateFormat, 'THESIS'> | Exclude<CreateFormat, 'POLL'>) {
    if (format === 'POLL') showPoll()
    else if (format === 'THESIS') showThesis()
    else showPost(format)
  }
  function showPost(format: PostFormat) {
    setShown('post')
    setPostFormat({ format })
    follow({
      type: format === 'TEXT' ? undefined : (format.toLowerCase() as SubmitType),
      ...places.current.post,
    })
    focusTab(postBox)
  }

  // Back to where the person came from in the site; the Home when the page was opened directly or
  // from another site.
  function leave() {
    const fromSite = document.referrer && new URL(document.referrer).origin === location.origin
    if (fromSite && window.history.length > 1) router.back()
    else router.push('/')
  }
  function cancel() {
    const written = postWritten.current?.() || thesisWritten.current?.() || pollWritten.current?.()
    if (written) setDiscarding(true)
    else leave()
  }

  return (
    <>
      <div ref={postBox} hidden={thesis || poll}>
        <PostEditor
          type={type === 'THESIS' || type === 'POLL' ? 'TEXT' : type}
          community={community}
          storageKey={storageKey}
          draftRef={postWritten}
          onCancel={cancel}
          onPublished={(path) => router.push(path)}
          related={related}
          preview={preview}
          onCommunityChange={(next) => {
            places.current.post.community = next?.slug ?? null
            follow({ community: places.current.post.community })
          }}
          onRelatedChange={(handles) => {
            places.current.post.related = handles.map(slugOf)
            follow({ related: places.current.post.related })
          }}
          onThesis={showThesis}
          onPoll={showPoll}
          formatRequest={postFormat}
          draftRequest={postDraft}
          onOpenThesisDraft={(draft) => {
            showThesis()
            setThesisDraft({ draft })
          }}
        />
      </div>
      {thesisOpened && (
        <div ref={thesisBox} hidden={!thesis}>
          <ThesisEditor
            community={thesisCommunity}
            storageKey={thesisStorageKey}
            suggested={suggested}
            author={author}
            draftRef={thesisWritten}
            onCancel={cancel}
            onFormat={showFormat}
            onCommunityChange={(next) => {
              places.current.thesis.community = next?.slug ?? null
              follow({ community: places.current.thesis.community })
            }}
            // To the author's theses, the new one first (specs/thesis-create TC-14).
            draftRequest={thesisDraft}
            onOpenPostDraft={(draft) => {
              if (draft.type === 'THESIS') return
              showPost(draft.type)
              setPostDraft({ draft })
            }}
            onPublished={(username) => router.push(`${communityPath('user', username)}?tab=theses`)}
          />
        </div>
      )}
      {pollOpened && (
        <div ref={pollBox} hidden={!poll}>
          <PollEditor
            community={pollCommunity}
            draftRef={pollWritten}
            onCancel={cancel}
            onFormat={showFormat}
            onCommunityChange={(next) => {
              places.current.poll.community = next?.slug ?? null
              follow({ community: places.current.poll.community })
            }}
            // To the new poll's page (PL-11).
            onPublished={(path) => router.push(path)}
          />
        </div>
      )}
      <DiscardDialog
        open={discarding}
        onOpenChange={setDiscarding}
        onDiscard={() => {
          if (storageKey) discardDraft(storageKey)
          if (thesisStorageKey) discardDraft(thesisStorageKey)
          leave()
        }}
      />
    </>
  )
}
