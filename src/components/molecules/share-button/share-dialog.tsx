'use client'

import { CheckIcon, LinkIcon, MailIcon } from 'lucide-react'
import Image from 'next/image'
import { useTranslations } from 'next-intl'
import { useEffect, useRef, useState, type ReactNode, type RefObject } from 'react'
import { XMark } from '@/components/ui/social-marks'
import { RedditMark, TelegramMark, WhatsAppMark } from '@/components/ui/share-marks'
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog'
import { cn } from '@/lib/utils'
import { SHARE_TARGETS, shareTargetUrl, type ShareKind, type ShareTarget } from './share-targets'

const ICONS: Record<ShareTarget, ReactNode> = {
  x: <XMark />,
  reddit: <RedditMark />,
  whatsapp: <WhatsAppMark />,
  telegram: <TelegramMark />,
  email: <MailIcon aria-hidden />,
}

/** Each network: a gray circle with its mark, its name under it (44px target). */
const OPTION =
  'group flex min-w-0 flex-1 flex-col items-center gap-2 rounded-xl py-1 type-meta font-semibold text-foreground outline-none focus-visible:ring-3 focus-visible:ring-ring/50'
const CIRCLE =
  'flex size-14 tap items-center justify-center rounded-full bg-muted transition-colors duration-150 group-hover:bg-muted-hover [&_svg]:size-6'

/** The close button, level with the title (the base dialog puts it in the corner). */
const CLOSE_AT_TITLE = '*:data-[slot=dialog-close]:top-5 *:data-[slot=dialog-close]:right-5'

type State = 'idle' | 'copied' | 'failed'

/**
 * The share window (specs/share-menu SM-01 to SM-05, SM-09, SM-10): its title says what is shared,
 * with the image other apps will show for a post or a thesis (or, without one, the text that goes
 * with the link). Then the networks, X, Reddit, WhatsApp, Telegram and email, each on its own share page
 * in a new tab, and the link itself in a field with "Copy link" (said on the button, and
 * announced). The focus starts on "Copy link" and goes back to Share on closing.
 */
export function ShareDialog({
  open,
  onOpenChange,
  url,
  kind,
  text,
  preview,
  returnFocusTo,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  /** The full link. */
  url: string
  kind: ShareKind
  /** What goes with the link to the networks, and the image's description. */
  text: string
  /** The share image (specs/share-preview), when there is one. */
  preview?: string
  returnFocusTo: RefObject<HTMLButtonElement | null>
}) {
  const t = useTranslations('share')
  const [state, setState] = useState<State>('idle')
  const copy = useRef<HTMLButtonElement>(null)
  const [broken, setBroken] = useState(false)
  const image = broken ? undefined : preview

  useEffect(() => {
    if (state === 'idle') return
    const timer = setTimeout(() => setState('idle'), 2000)
    return () => clearTimeout(timer)
  }, [state])

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(url)
      setState('copied')
    } catch {
      setState('failed')
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        closeLabel={t('close')}
        initialFocus={copy}
        finalFocus={returnFocusTo}
        className={cn(
          'grid-cols-[minmax(0,1fr)] gap-6 rounded-2xl p-6 sm:max-w-md',
          CLOSE_AT_TITLE,
        )}
      >
        <div className="flex min-w-0 flex-col gap-1 pr-8">
          {/* Loose classes, not a type-* utility: cn does not merge them with the base text-* (design-system.md). */}
          <DialogTitle className="text-xl leading-tight font-bold tracking-tight">
            {t(`titles.${kind}`)}
          </DialogTitle>
          {!image && text && <p className="truncate type-small text-muted-foreground">{text}</p>}
        </div>
        {image && (
          <Image
            src={image}
            alt={text}
            width={1200}
            height={630}
            // The image route answers already sized: nothing to optimize.
            unoptimized
            // A failed image leaves no broken box: the options are what matters.
            onError={() => setBroken(true)}
            className="h-auto w-full rounded-xl border bg-surface"
          />
        )}
        <div className="flex justify-between gap-1">
          {SHARE_TARGETS.map((target) => (
            <a
              key={target}
              href={shareTargetUrl(target, url, text)}
              {...(target === 'email' ? {} : { target: '_blank', rel: 'noopener noreferrer' })}
              className={OPTION}
            >
              <span aria-hidden className={CIRCLE}>
                {ICONS[target]}
              </span>
              <span>{t(`targets.${target}`)}</span>
              {/* Apart from the name, not glued to it (design-system.md, links with parts). */}
              {target !== 'email' && (
                <>
                  {' '}
                  <span className="sr-only">{t('newTab')}</span>
                </>
              )}
            </a>
          ))}
        </div>
        <div className="flex items-center gap-2 rounded-full bg-surface p-1.5 pl-4 dark:bg-muted">
          {/* The link as people read it; the button copies the whole of it. */}
          <span className="min-w-0 flex-1 truncate type-small text-muted-foreground">
            {url.replace(/^https?:\/\//, '')}
          </span>
          <button
            ref={copy}
            type="button"
            onClick={copyLink}
            className="inline-flex h-9 shrink-0 tap items-center gap-1.5 rounded-full bg-primary px-4 type-action text-primary-foreground outline-none focus-visible:ring-3 focus-visible:ring-ring/50 [&_svg]:size-4"
          >
            {state === 'copied' ? <CheckIcon aria-hidden /> : <LinkIcon aria-hidden />}
            {state === 'idle' ? t('copy') : t(state)}
          </button>
        </div>
        <span role="status" className="sr-only">
          {state === 'idle' ? '' : t(state)}
        </span>
      </DialogContent>
    </Dialog>
  )
}
