'use client'

import { createContext, use } from 'react'
import type { EditGroupField } from '../communities.types'

/**
 * How the header's "⋯" opens a moderator's windows (specs/header-actions HA-02, HA-05). Apart from
 * their providers, which travel only with a moderator's group page, and from the "⋯" module: the
 * right column's "Turn into a widget" uses them too, and a module the column imports travels twice
 * (its own entry, seo.md). Measured: importing community-actions there added 2.7 KB to a group.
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
