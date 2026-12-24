'use client'

import {
  CalendarIcon,
  ImagesIcon,
  ListOrderedIcon,
  MousePointerClickIcon,
  TextIcon,
  UsersIcon,
  type LucideIcon,
} from 'lucide-react'
import { useTranslations } from 'next-intl'
import type { WidgetType } from '@/lib/api/contract/widgets'

/** Each widget type's icon: in these cards and in the "Add widget" menu. */
export const WIDGET_TYPE_ICONS: Record<WidgetType, LucideIcon> = {
  TEXT: TextIcon,
  RULES: ListOrderedIcon,
  BUTTONS: MousePointerClickIcon,
  COMMUNITIES: UsersIcon,
  IMAGES: ImagesIcon,
  CALENDAR: CalendarIcon,
}

/**
 * "Edit widgets" without widgets yet (specs/edit-windows-light EL-09 to EL-11): every type as a
 * card, with its icon, its name and what it is for, as the "Add widget" menu says it. Picking one
 * opens its form. One column on a phone, two from sm.
 */
export function WidgetTypeCards({
  types,
  onPick,
  firstId,
}: {
  types: readonly WidgetType[]
  onPick: (type: WidgetType) => void
  /** The first card's id: where the focus goes when there is no "Add widget" (WCAG 2.4.3). */
  firstId?: string
}) {
  const t = useTranslations('communities.widgets')
  return (
    <ul className="grid gap-2 sm:grid-cols-2">
      {types.map((type, index) => {
        const Icon = WIDGET_TYPE_ICONS[type]
        return (
          <li key={type} className="flex">
            <button
              type="button"
              id={index === 0 ? firstId : undefined}
              onClick={() => onPick(type)}
              className="flex min-h-11 w-full tap items-start gap-3 rounded-xl bg-surface p-3 text-left outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50"
            >
              <Icon aria-hidden className="mt-0.5 size-5 shrink-0 text-muted-foreground" />
              <span className="flex min-w-0 flex-col gap-0.5">
                <span className="type-small font-bold">{t(`types.${type}`)}</span>
                <span className="type-meta text-muted-foreground">
                  {t(`editor.descriptions.${type}`)}
                </span>
              </span>
            </button>
          </li>
        )
      })}
    </ul>
  )
}
