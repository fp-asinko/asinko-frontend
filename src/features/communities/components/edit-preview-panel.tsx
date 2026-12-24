'use client'

import { EyeIcon, PencilIcon } from 'lucide-react'
import { useTranslations } from 'next-intl'
import type { ComponentProps, ReactNode } from 'react'
import { cn } from '@/lib/utils'

/**
 * The line under a window's header (or over its footer) only while content scrolls under it
 * (specs/edit-windows-light EL-07). Always a border, transparent without it: showing it moves
 * nothing.
 */
export const edgeLine = (shown: boolean) =>
  cn('transition-colors duration-150', shown ? 'border-border' : 'border-transparent')

/**
 * The preview beside the form, from lg, in "Edit profile", "Edit group" and "Edit widgets"
 * (specs/edit-windows-light EL-01 to EL-03): a gray panel with a line, its label and the preview,
 * which brings its own white card. No logo: that is the onboarding's dark panel (EL-04). The ✕
 * first, at the top right: the keyboard reaches it before the preview.
 */
export function EditPreviewPanel({
  label,
  close,
  children,
  className,
  ...props
}: Omit<ComponentProps<'aside'>, 'children'> & {
  label: string
  close?: ReactNode
  children: ReactNode
}) {
  return (
    <aside
      // Named by its label, which is hidden to be read once: the landmark says it.
      aria-label={label}
      {...props}
      className={cn(
        'relative hidden w-88 shrink-0 flex-col gap-3.5 border-l bg-surface px-7 pt-8 pb-7 lg:flex',
        className,
      )}
    >
      {close}
      <p aria-hidden className="type-section text-muted-foreground">
        {label}
      </p>
      {children}
    </aside>
  )
}

/**
 * Under lg, where there is no panel: "Preview" shows the preview in the window's body instead of
 * the form, and "Edit" brings the form back as it was (EL-13). The button says what it does, not
 * aria-previewing: a previewing "Edit" would read backwards. The same button in both: the focus stays on
 * it (EL-15).
 */
export function PreviewToggle({
  previewing,
  onPreviewingChange,
  className,
}: {
  previewing: boolean
  onPreviewingChange: (previewing: boolean) => void
  className?: string
}) {
  const t = useTranslations('communities.edit')
  const Icon = previewing ? PencilIcon : EyeIcon
  return (
    <button
      type="button"
      onClick={() => onPreviewingChange(!previewing)}
      className={cn(
        'inline-flex h-11 shrink-0 tap items-center gap-1.5 rounded-full bg-muted px-4 type-action font-bold outline-none hover:bg-muted-hover focus-visible:ring-3 focus-visible:ring-ring/50 md:h-9 lg:hidden',
        className,
      )}
    >
      <Icon aria-hidden className="size-4" />
      {previewing ? t('editToggle') : t('previewToggle')}
    </button>
  )
}
