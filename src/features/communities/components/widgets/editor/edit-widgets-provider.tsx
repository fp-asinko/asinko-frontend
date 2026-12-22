'use client'

import dynamic from 'next/dynamic'
import { useTranslations } from 'next-intl'
import { useRef, useState, type ReactNode } from 'react'
import type { CommunityWidget } from '../../../communities.types'
import { EditWidgetsContext } from '../../moderation-context'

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
  communityId,
  widgets,
  children,
}: {
  slug: string
  communityId: string
  widgets: CommunityWidget[]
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

  function openFrom(from: HTMLElement | null, rules?: string) {
    opener.current = from
    setRulesText(rules)
    setLayout(window.matchMedia(DESKTOP).matches ? 'modal' : 'sheet')
    setSaved(false)
    setSession((count) => count + 1)
    setOpen(true)
  }

  return (
    <EditWidgetsContext value={openFrom}>
      {children}
      <span role="status" className="sr-only">
        {saved ? t('saved') : ''}
      </span>
      {session > 0 && (
        <EditWidgetsDialog
          key={session}
          layout={layout}
          open={open}
          onOpenChange={setOpen}
          slug={slug}
          communityId={communityId}
          widgets={widgets}
          onSaved={() => setSaved(true)}
          returnFocusTo={opener}
          rulesText={rulesText}
        />
      )}
    </EditWidgetsContext>
  )
}
