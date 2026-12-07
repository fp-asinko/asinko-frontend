'use client'

import { SearchIcon } from 'lucide-react'
import dynamic from 'next/dynamic'
import { useTranslations } from 'next-intl'
import { useRef, useState, type KeyboardEvent } from 'react'
import { navLinkVariants } from '@/components/molecules/nav-link'
import { cn } from '@/lib/utils'

// The panel, the preview and the recents come the first time the search is touched (specs/search
// SR-28): one deferred module for the bar's panel and the phone's screen (design § 4).
const SearchSurface = dynamic(
  () => import('./search-surface').then((module) => module.SearchSurface),
  { ssr: false },
)

const PILL =
  'flex h-10 w-full items-center gap-2.5 rounded-full bg-surface px-4 text-left type-ui text-muted-foreground outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50'

/** A key that writes: what is typed before the panel arrives is not lost (design § 4). */
const writes = (event: KeyboardEvent) =>
  event.key.length === 1 && !event.ctrlKey && !event.metaKey && !event.altKey

/**
 * The search in the bars (specs/search SR-01, SR-05): the only search code on every page, so it
 * only draws a button. `bar` is the top bar's pill from md, which the panel covers when it opens;
 * `icon` the top bar's magnifier and `nav` the bottom bar's item, which open the full screen.
 */
export function SearchLauncher({ variant }: { variant: 'bar' | 'icon' | 'nav' }) {
  const t = useTranslations('common')
  const trigger = useRef<HTMLButtonElement>(null)
  // Asked for: the deferred module is on its way (on focus, before the click).
  const [requested, setRequested] = useState(false)
  const [open, setOpen] = useState(false)
  const [typed, setTyped] = useState('')
  const name = t('nav.search')

  const openWith = (text = '') => {
    // Keys typed while the panel is on its way add up (fast typists, a slow network).
    setTyped((before) => (open && text ? before + text : text))
    setRequested(true)
    setOpen(true)
  }

  return (
    <div className={variant === 'bar' ? 'relative w-full' : undefined}>
      <button
        ref={trigger}
        type="button"
        // The pill opens a non-modal panel with its combobox; the magnifiers, a dialog.
        aria-haspopup={variant === 'bar' ? undefined : 'dialog'}
        aria-expanded={open}
        onFocus={() => setRequested(true)}
        onPointerEnter={() => setRequested(true)}
        onClick={() => openWith()}
        onKeyDown={(event) => {
          if (variant !== 'bar' || !writes(event)) return
          event.preventDefault()
          openWith(event.key)
        }}
        className={
          variant === 'bar'
            ? // Hidden but focusable while the panel arrives: 'invisible' would drop the focus and the keys.
              cn(PILL, open && 'opacity-0')
            : cn(navLinkVariants({ variant: variant === 'nav' ? 'bar' : 'icon', active: open }))
        }
      >
        <span aria-hidden className={variant === 'nav' ? '[&_svg]:size-6' : undefined}>
          <SearchIcon className={variant === 'bar' ? 'size-4 shrink-0' : undefined} />
        </span>
        {variant === 'bar' && (
          <span aria-hidden className="truncate">
            {t('header.search')}
          </span>
        )}
        {variant === 'nav' && <span aria-hidden>{name}</span>}
        <span className="sr-only">{name}</span>
      </button>
      {requested && (
        <SearchSurface
          mode={variant === 'bar' ? 'panel' : 'dialog'}
          open={open}
          initialText={typed}
          onOpenChange={setOpen}
          returnFocusTo={trigger}
        />
      )}
    </div>
  )
}
