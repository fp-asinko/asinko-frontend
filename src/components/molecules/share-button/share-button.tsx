'use client'

import dynamic from 'next/dynamic'
import { useLocale } from 'next-intl'
import { useRef, useState, type ComponentProps } from 'react'
import type { ShareKind } from './share-targets'

/** The window comes on first use (specs/share-menu SM-07). */
const loadDialog = () => import('./share-dialog').then((module) => module.ShareDialog)
// ssr: false gives it its own Suspense: while its code comes, the nearest one (a feed's) does not
// go back to its skeleton (the PO saw Share "loading", 2026-10-21). It opens on a click: no SSR.
const ShareDialog = dynamic(loadDialog, { ssr: false })

/**
 * Shares a page of the site (specs/comment-threads CT-11, specs/share-menu): on a phone, the
 * system's share sheet. Elsewhere, the share window: copy the link, X, WhatsApp, Telegram and
 * email, with the share image of a post or a thesis (SM-01), and the same window for a group, an
 * asset, a profile or a comment (SM-09). `href` and `share.preview` are paths of the site without
 * the locale (a post's path: /post/1/slug), which get the page's; `href` can also be a fragment of
 * this page (#comment-1). The look comes from where it sits.
 */
export function ShareButton({
  href,
  share,
  children,
  ...props
}: Omit<ComponentProps<'button'>, 'onClick' | 'type'> & {
  href: string
  share: {
    /** What is shared: the window's title. */
    kind: ShareKind
    /** The text that goes with the link: a post's title, a thesis' claim, a group's handle. */
    text: string
    /** Its share image (specs/share-preview), when it has one. */
    preview?: string
  }
}) {
  const locale = useLocale()
  const [dialog, setDialog] = useState<{ open: boolean; url: string } | null>(null)
  const button = useRef<HTMLButtonElement>(null)

  const localized = (path: string) => (path.startsWith('/') ? `/${locale}${path}` : path)

  async function open() {
    // Without the query (a sort, a search): the link is to the page, as anyone would open it.
    const base = `${window.location.origin}${window.location.pathname}`
    const url = new URL(localized(href), base).href
    const phone = window.matchMedia('(pointer: coarse)').matches
    if (phone && typeof navigator.share === 'function') {
      // Closing the sheet rejects: nothing to say.
      await navigator.share({ url }).catch(() => {})
      return
    }
    setDialog({ open: true, url })
  }

  return (
    <>
      <button
        ref={button}
        type="button"
        aria-haspopup="dialog"
        {...props}
        onClick={open}
        onPointerEnter={() => void loadDialog()}
        onFocus={() => void loadDialog()}
      >
        {children}
      </button>
      {dialog && (
        <ShareDialog
          open={dialog.open}
          onOpenChange={(next) => setDialog({ ...dialog, open: next })}
          url={dialog.url}
          kind={share.kind}
          text={share.text}
          preview={share.preview ? localized(share.preview) : undefined}
          returnFocusTo={button}
        />
      )}
    </>
  )
}
