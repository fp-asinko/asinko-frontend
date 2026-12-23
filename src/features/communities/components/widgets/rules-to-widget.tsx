'use client'

import { LayoutListIcon } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { requestEditWidgets, useOpenEditWidgets } from '../moderation-context'

/**
 * Under the group's rules text, for its moderators: "Turn into a widget" opens "Edit widgets" with
 * them as a new Rules widget, numbered and with descriptions (specs/community-widgets CW-05, PO
 * 2026-12-22). Saved, the details card stops showing the text: the widget has them. Nothing outside
 * a moderator's group page, where the window is not. Inside the page it opens the window itself;
 * from the desktop right column (`requests`), another route, it asks the page for it.
 */
export function RulesToWidget({ rules, requests = false }: { rules: string; requests?: boolean }) {
  const t = useTranslations('communities.widgets.about')
  const open = useOpenEditWidgets() ?? (requests ? requestEditWidgets : null)
  if (!open) return null
  return (
    <button
      type="button"
      aria-haspopup="dialog"
      onClick={(event) => open(event.currentTarget, rules)}
      className="mt-2 inline-flex min-h-8 tap items-center gap-1.5 rounded-full border border-border-strong bg-background px-3 type-action outline-none hover:bg-surface focus-visible:ring-3 focus-visible:ring-ring/50 [&_svg]:size-3.5"
    >
      <LayoutListIcon aria-hidden />
      {t('toWidget')}
    </button>
  )
}
