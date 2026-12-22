'use client'

import { CheckIcon, EllipsisIcon } from 'lucide-react'
import dynamic from 'next/dynamic'
import { useTranslations } from 'next-intl'
import { createContext, use, useId, useRef, useState, useTransition } from 'react'
import { HoverHint } from '@/components/molecules/hover-hint'
import { useAuthGate } from '@/components/organisms/auth-gate'
import { JoinButton, useJoined } from '@/components/organisms/join'
import { useRouter } from '@/i18n/navigation'
import { joinCommunity } from '@/lib/communities/join-community.action'
import { leaveCommunity } from '@/lib/communities/leave-community.action'
import { cn } from '@/lib/utils'
import type { CommunityPage, EditGroupField } from '../communities.types'

// Loaded the first time someone wants to leave: most visits never open it (JS budget, seo.md).
const LeaveDialog = dynamic(() => import('./leave-dialog').then((mod) => mod.LeaveDialog), {
  ssr: false,
})

// The "⋯" menu comes on the first open, and is fetched ahead when the pointer or the focus reaches
// its button, as the profile's menu (specs/header-actions HA-07).
const loadMorePopup = () => import('./header-more-menu-popup')
const HeaderMoreMenuPopup = dynamic(
  () => loadMorePopup().then((module) => module.HeaderMoreMenuPopup),
  { ssr: false },
)

const PILL =
  'inline-flex h-8 tap items-center gap-1.5 rounded-full px-3.5 type-action outline-none focus-visible:ring-3 focus-visible:ring-ring/50 aria-disabled:cursor-wait'

/** The header's round buttons: the membership as a check and the "⋯" (specs/header-actions). */
const ROUND =
  'inline-flex size-8 tap items-center justify-center rounded-full bg-muted outline-none hover:bg-muted-hover focus-visible:ring-3 focus-visible:ring-ring/50 aria-disabled:cursor-wait aria-expanded:bg-muted-hover [&_svg]:size-4'

/**
 * The membership of a community (specs/community-pages § 4): Join; once a member, "Joined"
 * (tapping it asks to leave); a principal moderator cannot leave and is told so. Optimistic,
 * shared with the cards and the column through JoinedProvider, and the page refreshes in the
 * background after each change. In a page's header, once a member, a check: simpler and smaller
 * (specs/header-actions HA-01b); the favorite star went to its "⋯" (HA-02).
 */
export function CommunityActions({
  slug,
  handle,
  membership,
  variant = 'community',
  appearance = 'pill',
  focusFallbackId,
}: Pick<CommunityPage, 'slug' | 'handle'> & {
  membership: CommunityPage['viewerMembership']
  /** check: a page's header, once a member (HA-01b). */
  appearance?: 'pill' | 'check'
  /**
   * A profile follows (joins the personal channel).
   */
  variant?: 'community' | 'user'
  /** Where the focus goes when Join turns into "Joined" under it (as the cards, CF-14). */
  focusFallbackId?: string
}) {
  const user = variant === 'user'
  const t = useTranslations('communities.actions')
  const joined = useJoined()
  const router = useRouter()
  const { openGate } = useAuthGate()
  const [confirming, setConfirming] = useState(false)
  // Mounted from the first opening on, so closing can animate.
  const [dialogMounted, setDialogMounted] = useState(false)
  const [error, setError] = useState(false)
  const [pending, startTransition] = useTransition()
  // The principal moderator's reason, shown by tapping its check.
  const [told, setTold] = useState(false)
  const toldId = useId()

  const member = joined.has(slug) || (membership !== null && !joined.hasLeft(slug))
  const check = appearance === 'check'

  if (membership === 'PRINCIPAL_MODERATOR' && member) {
    if (check) {
      // Nothing to do but say why it cannot leave: on hover, its bubble; tapped (a phone, the
      // keyboard), the same under it, until the focus leaves (HA-01b, 2026-12-22).
      return (
        <span className="relative inline-flex">
          <HoverHint label={t('principalHint')} align="end">
            <button
              type="button"
              aria-label={t('principalCheck')}
              aria-expanded={told}
              aria-controls={toldId}
              onClick={() => setTold(!told)}
              onBlur={() => setTold(false)}
              className={ROUND}
            >
              <CheckIcon aria-hidden />
            </button>
          </HoverHint>
          <span
            id={toldId}
            role="status"
            className={
              told
                ? 'absolute top-full right-0 z-10 mt-1 rounded-md border bg-background px-2 py-1 type-meta whitespace-nowrap'
                : 'sr-only'
            }
          >
            {told ? t('principalHint') : ''}
          </span>
        </span>
      )
    }
    return (
      <div className="flex items-center gap-2">
        <span className={cn(PILL, 'bg-muted text-muted-foreground')}>
          {t('principal')}
          <span className="sr-only">. {t('principalHint')}</span>
        </span>
      </div>
    )
  }

  if (!member) {
    return (
      <JoinButton
        slug={slug}
        handle={handle}
        action={joinCommunity}
        label={user ? 'follow' : 'join'}
        focusFallbackId={focusFallbackId}
      />
    )
  }

  function leave() {
    setConfirming(false)
    setError(false)
    joined.markLeft(slug)
    startTransition(async () => {
      const result = await leaveCommunity(slug)
      if (result.ok) {
        startTransition(() => router.refresh())
        return
      }
      joined.unmark(slug)
      if (result.error === 'api.errors.UNAUTHENTICATED') openGate('join')
      else setError(true)
    })
  }

  const state = t(user ? 'following' : 'member')
  // One message, never two glued (i18n.md): "Member. Leave #macro".
  const checkName = t(user ? 'followingUnfollow' : 'memberLeave', { handle })
  const button = (
    <button
      type="button"
      aria-disabled={pending || undefined}
      aria-haspopup="dialog"
      onClick={() => {
        if (pending) return
        setConfirming(true)
        setDialogMounted(true)
      }}
      className={check ? ROUND : cn(PILL, 'bg-muted hover:bg-muted-hover')}
    >
      {check ? (
        <>
          <CheckIcon aria-hidden />
          <span className="sr-only">{checkName}</span>
        </>
      ) : (
        <>
          {t(user ? 'following' : 'joined')}
          <span className="sr-only">. {t(user ? 'unfollowHint' : 'leaveHint', { handle })}</span>
        </>
      )}
    </button>
  )

  return (
    <div className="relative flex items-center gap-2">
      {check ? (
        <HoverHint label={state} align="end">
          {button}
        </HoverHint>
      ) : (
        button
      )}
      {dialogMounted && (
        <LeaveDialog
          variant={user ? 'unfollow' : 'leave'}
          handle={handle}
          open={confirming}
          onConfirm={leave}
          onClose={() => setConfirming(false)}
        />
      )}
      {error && (
        <span
          role="alert"
          className="absolute top-full right-0 z-10 mt-1 rounded-md bg-background px-1.5 py-0.5 type-meta whitespace-nowrap text-destructive"
        >
          {t('error')}
        </span>
      )}
    </div>
  )
}

/**
 * How the header's "⋯" opens a moderator's windows (specs/header-actions HA-02, HA-05). Here, not
 * with their providers: the "⋯" travels with every community page, and the providers only with a
 * moderator's group page; and not in a module of their own, which costs every page (HA-07, seo.md).
 * `from` gets the focus back on closing.
 */
export type OpenEditGroup = (field?: EditGroupField, from?: HTMLElement | null) => void
/** With `rules`, the window starts with them as a new Rules widget (CW-05, PO 2026-12-22). */
export type OpenEditWidgets = (from: HTMLElement | null, rules?: string) => void

export const EditGroupContext = createContext<OpenEditGroup | null>(null)
export const EditWidgetsContext = createContext<OpenEditWidgets | null>(null)

/** null outside a moderator's group page: nothing to open. */
export function useOpenEditGroupOptional() {
  return use(EditGroupContext)
}

/** null outside a moderator's group page: nothing to open. */
export function useOpenEditWidgets() {
  return use(EditWidgetsContext)
}

/**
 * The header's "⋯" (specs/header-actions HA-02, HA-03): the favorite mark for a member and, on a
 * moderator's group page, "Edit group" and "Edit widgets". With nothing to offer, nothing shows.
 * The favorite's logic goes with the menu, loaded on the first open (HA-07): this button travels
 * with every community page.
 */
export function HeaderMoreMenu({
  slug,
  handle,
  membership,
  favorite,
}: Pick<CommunityPage, 'slug' | 'handle'> & {
  membership: CommunityPage['viewerMembership']
  favorite: boolean | null
}) {
  const t = useTranslations('communities.actions')
  const joined = useJoined()
  const openEditGroup = useOpenEditGroupOptional()
  const openEditWidgets = useOpenEditWidgets()
  const trigger = useRef<HTMLButtonElement>(null)
  const [open, setOpen] = useState(false)
  const [requested, setRequested] = useState(false)
  // The trigger is outside the menu: pressing it while open closes it (outside press), so the
  // click that follows must not open it again (as the profile's menu).
  const wasOpen = useRef(false)

  // The star only for a member (the backend answers 404 NOT_MEMBER otherwise, CP-06).
  const member = joined.has(slug) || (membership !== null && !joined.hasLeft(slug))
  if (!member && !openEditGroup && !openEditWidgets) return null

  return (
    <span className="relative inline-flex">
      <HoverHint label={t('moreHint')} align="end">
        <button
          ref={trigger}
          type="button"
          aria-haspopup="menu"
          aria-expanded={open}
          aria-label={t('more', { handle })}
          onPointerEnter={loadMorePopup}
          onFocus={loadMorePopup}
          onPointerDown={() => (wasOpen.current = open)}
          onClick={() => {
            setRequested(true)
            setOpen(!wasOpen.current)
            wasOpen.current = false
          }}
          className={ROUND}
        >
          <EllipsisIcon aria-hidden />
        </button>
      </HoverHint>
      {requested && (
        <HeaderMoreMenuPopup
          open={open}
          onOpenChange={setOpen}
          anchor={trigger}
          slug={slug}
          favorite={member ? (favorite ?? false) : null}
          onEditGroup={openEditGroup && (() => openEditGroup(undefined, trigger.current))}
          onEditWidgets={openEditWidgets && (() => openEditWidgets(trigger.current))}
        />
      )}
    </span>
  )
}
