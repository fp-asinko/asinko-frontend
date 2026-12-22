'use client'

import { PencilIcon, StarIcon } from 'lucide-react'
import { useTranslations } from 'next-intl'
import type { RefObject } from 'react'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
} from '@/components/ui/dropdown-menu'
import { cn } from '@/lib/utils'
import { useFavorite } from '../hooks/use-favorite'

const ITEM = 'min-h-10 gap-3 px-2.5 type-ui [&_svg]:size-4.5 [&_svg]:text-muted-foreground'

/**
 * The header's "⋯" menu (specs/header-actions HA-02, HA-06), loaded on the first open: the
 * favorite mark, then a moderator's tools. Base UI's menu: arrows, Enter and Escape, and the focus
 * back on the "⋯" on closing; the windows it opens give it back there too (HA-05).
 */
export function HeaderMoreMenuPopup({
  open,
  onOpenChange,
  anchor,
  slug,
  favorite,
  onEditGroup,
  onEditWidgets,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  anchor: RefObject<HTMLButtonElement | null>
  slug: string
  /** null: not a member, no star (the backend answers 404 NOT_MEMBER, CP-06). */
  favorite: boolean | null
  onEditGroup: (() => void) | null
  onEditWidgets: (() => void) | null
}) {
  const t = useTranslations('communities.actions')
  const tGroup = useTranslations('communities.editGroup')
  const tWidgets = useTranslations('communities.widgets.editor')
  const moderates = onEditGroup || onEditWidgets
  // Mounted from the first open on: the mark and its error outlive the menu's closing.
  const star = useFavorite(slug, favorite ?? false)

  return (
    <>
      <DropdownMenu open={open} onOpenChange={onOpenChange}>
        <DropdownMenuContent anchor={anchor} finalFocus={anchor} align="end" className="w-56 p-1.5">
          {favorite !== null && (
            <DropdownMenuItem className={ITEM} onClick={star.toggle}>
              <StarIcon aria-hidden className={cn(star.favorite && 'fill-current')} />
              {t(star.favorite ? 'favoriteItemRemove' : 'favoriteItemAdd')}
            </DropdownMenuItem>
          )}
          {favorite !== null && moderates && <DropdownMenuSeparator />}
          {onEditGroup && (
            <DropdownMenuItem className={ITEM} onClick={onEditGroup}>
              <PencilIcon aria-hidden />
              {tGroup('button')}
            </DropdownMenuItem>
          )}
          {onEditWidgets && (
            <DropdownMenuItem className={ITEM} onClick={onEditWidgets}>
              <PencilIcon aria-hidden />
              {tWidgets('edit')}
            </DropdownMenuItem>
          )}
        </DropdownMenuContent>
      </DropdownMenu>
      {/* Under the "⋯", whose box holds it, as the star's before (FV-04). */}
      {star.error && (
        <span
          role="alert"
          className="absolute top-full right-0 z-10 mt-1 rounded-md bg-background px-1.5 py-0.5 type-meta whitespace-nowrap text-destructive"
        >
          {t('error')}
        </span>
      )}
    </>
  )
}
