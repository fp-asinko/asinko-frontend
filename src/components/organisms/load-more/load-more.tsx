'use client'

import { useLocale } from 'next-intl'
import { useEffect, useRef, useState, useTransition, type ReactNode } from 'react'
import type { ActionResult } from '@/lib/result'
import { cn } from '@/lib/utils'

/** The next page, already rendered on the server as list items. */
export type MorePage = { items: ReactNode; count: number; nextCursor: string | null }

/** Its texts, from each list's own namespace. */
type Translate = (
  key: 'button' | 'loading' | 'error' | 'loaded',
  values?: { count: number },
) => string

/**
 * "Load more" of every list: the next page arrives rendered and is appended. The button goes away
 * when there are no more pages. With `auto` it also loads by itself when it comes into view (H-16):
 * there the button is the accessible fallback of the scroll.
 *
 * Focus (WCAG 2.4.3): after a load the person asked for (click or keyboard), focus moves to the
 * first new item, so it is not left behind the new content nor lost when the button goes away.
 */
export function LoadMorePages<Page extends MorePage>({
  cursor,
  load: fetchPage,
  t,
  auto = false,
  className,
  wrapPage = (list) => list,
}: {
  cursor: string
  load: (cursor: string, locale: string) => Promise<ActionResult<Page>>
  t: Translate
  auto?: boolean
  /** For each page's list. */
  className?: string
  wrapPage?: (list: ReactNode, page: Page) => ReactNode
}) {
  const locale = useLocale()
  const [pages, setPages] = useState<Page[]>([])
  const [next, setNext] = useState<string | null>(cursor)
  const [announcement, setAnnouncement] = useState('')
  const [failed, setFailed] = useState(false)
  const [pending, startTransition] = useTransition()
  const button = useRef<HTMLButtonElement>(null)
  const lastPage = useRef<HTMLUListElement>(null)
  const focusNewPage = useRef(false)

  function load(byHand: boolean) {
    if (!next || pending) return
    setFailed(false)
    // Emptied first: two loads of the same size are announced both times.
    setAnnouncement('')
    focusNewPage.current = byHand
    startTransition(async () => {
      // Without a connection it rejects: said here, not by the page's error.
      const result = await fetchPage(next, locale).catch(() => null)
      if (!result?.ok) {
        setFailed(true)
        return
      }
      // Updates after an await leave the transition: unwrapped, the new items suspend while their
      // code loads and the list falls back to its skeleton, which sends the reader to the top.
      startTransition(() => {
        setPages((loaded) => [...loaded, result.data])
        setNext(result.data.nextCursor)
        setAnnouncement(t('loaded', { count: result.data.count }))
      })
    })
  }

  // Move focus to the first item of the page that just arrived, when asked by hand.
  useEffect(() => {
    if (!focusNewPage.current) return
    focusNewPage.current = false
    const list = lastPage.current
    // The item itself when nothing in it takes the focus; the list when the page came empty.
    const item = list?.querySelector<HTMLElement>('li') ?? list
    const first = item?.querySelector<HTMLElement>('article, a, button') ?? item
    if (!first) return
    // Focusable only from here; a link or a button already is.
    if (first.tabIndex < 0) first.tabIndex = -1
    first.focus()
  }, [pages])

  // Loads by itself when the button scrolls into view, except after a failure (then: by hand).
  useEffect(() => {
    const target = button.current
    if (!auto || !target || failed || pending || typeof IntersectionObserver === 'undefined') return
    const observer = new IntersectionObserver((entries) => {
      if (entries.some((entry) => entry.isIntersecting)) load(false)
    })
    observer.observe(target)
    return () => observer.disconnect()
    // load reads the latest state through these dependencies.
    // eslint-disable-next-line react-hooks/exhaustive-deps -- load is recreated each render
  }, [next, failed, pending])

  return (
    <>
      {pages.map((page, index) => (
        <div key={index} className="contents">
          {wrapPage(
            <ul
              ref={index === pages.length - 1 ? lastPage : undefined}
              className={cn(
                'divide-y border-t outline-none [&_article]:outline-none [&_article:focus-visible]:ring-3 [&_article:focus-visible]:ring-ring/50 [&_article:focus-visible]:ring-inset [&_li]:outline-none [&_li:focus-visible]:ring-3 [&_li:focus-visible]:ring-ring/50 [&_li:focus-visible]:ring-inset',
                className,
              )}
            >
              {page.items}
            </ul>,
            page,
          )}
        </div>
      ))}
      <p role="status" className="sr-only">
        {announcement}
      </p>
      {next && (
        <div className="flex flex-col items-center gap-2 border-t px-4 py-4">
          {failed && (
            <p role="alert" className="type-meta text-destructive">
              {t('error')}
            </p>
          )}
          <button
            ref={button}
            type="button"
            onClick={() => load(true)}
            aria-disabled={pending || undefined}
            className="inline-flex h-11 tap items-center rounded-full bg-muted px-5 type-action text-muted-foreground outline-none hover:bg-muted-hover hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 aria-disabled:cursor-wait"
          >
            {pending ? t('loading') : t('button')}
          </button>
        </div>
      )}
    </>
  )
}
