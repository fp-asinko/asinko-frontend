'use client'

import dynamic from 'next/dynamic'
import { use, useRef, useState, type ReactNode } from 'react'
import { useRouter } from '@/i18n/navigation'
import type { EditableGroup, EditGroupField } from '../../communities.types'
import { EditGroupContext } from '../moderation-context'

/** The window comes on first use: no group page pays for it in its first load (seo.md). */
export const loadEditGroupDialog = () =>
  import('./edit-group-dialog').then((module) => module.EditGroupDialog)
// It opens on a click: no SSR, and its own Suspense (as "Edit profile").
const EditGroupDialog = dynamic(loadEditGroupDialog, { ssr: false })

/** From md the window; under it the full screen. */
const DESKTOP = '(min-width: 768px)'

/**
 * "Edit group" for its moderators (specs/community-edit CE-01 to CE-05): holds the window for the
 * header's "⋯" (specs/header-actions HA-02) and for the steps of "Get your group started", which open it on their field. Saved, the
 * page refreshes to show it. The focus goes back to whatever opened it (WCAG 2.4.3).
 */
export function EditGroupProvider({
  group,
  children,
}: {
  group: EditableGroup
  children: ReactNode
}) {
  const router = useRouter()
  const [open, setOpen] = useState(false)
  const [layout, setLayout] = useState<'sheet' | 'modal'>('modal')
  const [field, setField] = useState<EditGroupField | null>(null)
  // Each opening starts from what is saved (a new key); 0: never opened, nothing loaded.
  const [opening, setOpening] = useState(0)
  const opener = useRef<HTMLElement | null>(null)

  function openOn(next?: EditGroupField, from?: HTMLElement | null) {
    opener.current =
      from ?? (document.activeElement instanceof HTMLElement ? document.activeElement : null)
    setLayout(window.matchMedia(DESKTOP).matches ? 'modal' : 'sheet')
    setField(next ?? null)
    setOpening((count) => count + 1)
    setOpen(true)
  }

  return (
    <EditGroupContext value={openOn}>
      {children}
      {opening > 0 && (
        <EditGroupDialog
          key={opening}
          layout={layout}
          open={open}
          onOpenChange={setOpen}
          group={group}
          field={field}
          returnFocusTo={opener}
          onSaved={() => router.refresh()}
        />
      )}
    </EditGroupContext>
  )
}

function useOpenEditGroup() {
  const open = use(EditGroupContext)
  if (!open) throw new Error('Inside EditGroupProvider only')
  return open
}

// Intent before the click: by the time it lands, the window is usually there.
const preload = {
  onPointerEnter: () => void loadEditGroupDialog(),
  onFocus: () => void loadEditGroupDialog(),
}

/** A step of "Get your group started" (CE-07): an outlined pill, as a link too. */
export const STEP_PILL =
  'inline-flex h-11 tap items-center gap-1.5 rounded-full border border-input px-4 type-action outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50 md:h-9 [&_svg]:size-4'

/** A step of "Get your group started" (CE-07): opens the window on its field. */
export function EditGroupPrompt({
  field,
  children,
}: {
  field: EditGroupField
  children: ReactNode
}) {
  const open = useOpenEditGroup()
  return (
    <button
      type="button"
      aria-haspopup="dialog"
      {...preload}
      onClick={() => open(field)}
      className={STEP_PILL}
    >
      {children}
    </button>
  )
}
