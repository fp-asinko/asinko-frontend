'use client'

import dynamic from 'next/dynamic'
import { useTranslations } from 'next-intl'
import { useEffect, useEffectEvent, useRef, useState, type ReactNode } from 'react'
import type { CommunityWidget } from '../../../communities.types'
import {
  EDIT_WIDGETS_EVENT,
  EditWidgetsContext,
  type EditWidgetsRequest,
} from '../../moderation-context'
import type { PreviewAbout } from './widgets-preview'

/** The window comes on first use: only a moderator ever opens it (seo.md). */
export const loadEditWidgetsDialog = () =>
  import('./edit-widgets-dialog').then((module) => module.EditWidgetsDialog)
// ssr: false gives it its own Suspense: while its code comes, the nearest one (a feed's) does not
// go back to its skeleton (the PO saw Share "loading", 2026-10-21). It opens on a click: no SSR.
const EditWidgetsDialog = dynamic(loadEditWidgetsDialog, { ssr: false })

/** From lg the window; under it the full screen, as "Edit profile". */
const DESKTOP = '(min-width: 1024px)'

/**
 * "Edit widgets", a moderator's tool (specs/community-widgets CW-08), opened from the header's "⋯"
 * (specs/header-actions HA-02, HA-05): holds the window with the group's widgets. After saving, the
 * page shows them and it is said; the focus comes back to what opened it.
 */
export function EditWidgetsProvider({
  slug,
  about,
  communityId,
  widgets,
  updatedAt,
  children,
}: {
  slug: string
  /** "Community details", for the window's preview (specs/edit-widgets-style EW-07). */
  about: PreviewAbout
  communityId: string
  widgets: CommunityWidget[]
  /** When they were last saved: the editor sends it back so it does not overwrite another's. */
  updatedAt: string | null
  children: ReactNode
}) {
  const t = useTranslations('communities.widgets.editor')
  const [open, setOpen] = useState(false)
  const [layout, setLayout] = useState<'sheet' | 'modal'>('modal')
  const [saved, setSaved] = useState(false)
  // Each opening starts again from what is saved: never what was discarded, never a widget saved
  // since without its id (the page brought it back with one). 0: never opened, nothing loaded.
  const [session, setSession] = useState(0)
  const opener = useRef<HTMLElement | null>(null)
  const [rulesText, setRulesText] = useState<string | undefined>()
  // "Reload" after a conflict (specs/backend-answer-1223 BA-12): the save it started from, until the
  // page brings another one; then the window starts again from it, still open.
  const [reloadingFrom, setReloadingFrom] = useState<string | null | undefined>()
  const reloaded = reloadingFrom !== undefined && reloadingFrom !== updatedAt

  function openFrom(from: HTMLElement | null, rules?: string) {
    opener.current = from
    setRulesText(rules)
    setLayout(window.matchMedia(DESKTOP).matches ? 'modal' : 'sheet')
    setSaved(false)
    setReloadingFrom(undefined)
    setSession((count) => count + 1)
    setOpen(true)
  }

  // The desktop right column asks for the window from its own route (CW-05).
  const onRequest = useEffectEvent((event: Event) => {
    const { from, rules } = (event as CustomEvent<EditWidgetsRequest>).detail
    openFrom(from, rules)
  })
  useEffect(() => {
    const listener = (event: Event) => onRequest(event)
    window.addEventListener(EDIT_WIDGETS_EVENT, listener)
    return () => window.removeEventListener(EDIT_WIDGETS_EVENT, listener)
  }, [])

  return (
    <EditWidgetsContext value={openFrom}>
      {children}
      <span role="status" className="sr-only">
        {saved ? t('saved') : ''}
      </span>
      {session > 0 && (
        <EditWidgetsDialog
          key={reloaded ? `${session}-${updatedAt}` : session}
          layout={layout}
          open={open}
          onOpenChange={setOpen}
          slug={slug}
          handle={about.handle}
          about={about}
          communityId={communityId}
          widgets={widgets}
          updatedAt={updatedAt}
          onReload={() => setReloadingFrom(updatedAt)}
          onSaved={() => setSaved(true)}
          returnFocusTo={opener}
          rulesText={rulesText}
        />
      )}
    </EditWidgetsContext>
  )
}
