'use client'

import { useLocale, useTranslations } from 'next-intl'
import { useEffect, useRef, useState, type RefObject } from 'react'
import { useRouter } from '@/i18n/navigation'
import type { Locale } from '@/i18n/routing'
import { searchPath } from '../lib/search-path'

/**
 * What the launcher loads on first use (specs/search design § 4): the bar's panel or the phone's
 * full screen. For now only the field, which opens the results page on Enter; the preview and the
 * recents come with the panel (tasks 5 to 7).
 */
type SurfaceProps = {
  mode: 'panel' | 'dialog'
  open: boolean
  initialText: string
  onOpenChange: (open: boolean) => void
  returnFocusTo: RefObject<HTMLElement | null>
}

export function SearchSurface({ open, ...props }: SurfaceProps) {
  return open ? <OpenSurface {...props} /> : null
}

function OpenSurface({
  mode,
  initialText,
  onOpenChange,
  returnFocusTo,
}: Omit<SurfaceProps, 'open'>) {
  const t = useTranslations('common')
  const locale = useLocale() as Locale
  const router = useRouter()
  const input = useRef<HTMLInputElement>(null)
  const [text, setText] = useState(initialText)

  // Mounted on each open: starts with what was typed on the launcher.
  useEffect(() => {
    input.current?.focus()
  }, [])

  const close = () => {
    onOpenChange(false)
    returnFocusTo.current?.focus()
  }

  return (
    <form
      role="search"
      className={
        mode === 'panel'
          ? 'absolute inset-x-0 top-0 z-50'
          : 'fixed inset-0 z-50 bg-background p-2 pt-[calc(0.5rem+env(safe-area-inset-top))]'
      }
      onSubmit={(event) => {
        event.preventDefault()
        if (!text.trim()) return
        onOpenChange(false)
        router.push(searchPath(locale, { q: text }))
      }}
    >
      <input
        ref={input}
        type="search"
        value={text}
        aria-label={t('nav.search')}
        onChange={(event) => setText(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === 'Escape') close()
        }}
        onBlur={() => mode === 'panel' && onOpenChange(false)}
        className="h-10 w-full rounded-full border border-input bg-background px-4 text-base outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
      />
    </form>
  )
}
