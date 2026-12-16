'use client'

import {
  AlignLeftIcon,
  ChartBarIcon,
  ImageIcon,
  LinkIcon,
  QuoteIcon,
  TargetIcon,
} from 'lucide-react'
import { useTranslations } from 'next-intl'
import { useEffect, useRef, type ReactNode } from 'react'
import { TabsList, TabsTrigger } from '@/components/ui/tabs'

/** What the page creates: a post in one of its formats, or a thesis (specs/thesis-create TC-01). */
export type CreateFormat = 'THOUGHT' | 'TEXT' | 'LINK' | 'IMAGE' | 'POLL' | 'THESIS'

/**
 * A format, as Reddit's tabs: its name, a line under the chosen one (SF-02), on the row's border
 * (shadcn's sits 5px below it). In phones, only the names: with their icons the five did not
 * fit 360px (390 to 399px, measured in en, es and pt); from sm, the icons too. And 6px a side, not
 * 8: Chrome on Linux rounds each letter's width up to a pixel, 12px more than Windows along the
 * row, and with 8 Portuguese kept 2.6px (the CI overflowed Drafts by 8, 2026-11-07).
 */
const FORMAT =
  'h-10 flex-none gap-1.5 rounded-none border-0 px-1.5 type-action text-muted-foreground hover:text-foreground data-active:text-foreground group-data-horizontal/tabs:after:-bottom-px sm:px-3 [&_svg]:hidden [&_svg]:size-4 sm:[&_svg]:block'

/**
 * The formats on top of the editors, as Reddit's (specs/submit-form-layout SF-02), inside their
 * `Tabs`: the post's four, the poll and the thesis. Icons and names: room enough here.
 */
export function FormatTabs({ trailing }: { trailing?: ReactNode } = {}) {
  const t = useTranslations('composer.type')
  const list = useRef<HTMLDivElement>(null)
  // Marks the row `data-end` while its last tab shows whole, so its fade goes (scroll-row), and
  // on arrival brings the chosen tab into view: the page can open on Thesis, the last one
  // (PL-01b). Only the row scrolls, never the page. Without IntersectionObserver, no fade.
  useEffect(() => {
    const row = list.current
    if (!row) return
    const chosen = row.querySelector<HTMLElement>('[role="tab"][aria-selected="true"]')
    // Measured on screen (offsetLeft counts from another box), plus the fade's 24px: the chosen
    // one shows whole and clear. Past the end, the browser stops at the end.
    const past = chosen
      ? chosen.getBoundingClientRect().right - row.getBoundingClientRect().right
      : 0
    if (past > 0) row.scrollLeft += past + 24
    const last = [...row.querySelectorAll<HTMLElement>('[role="tab"]')].at(-1)
    if (!last || typeof IntersectionObserver === 'undefined') {
      row.dataset.end = ''
      return
    }
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) row.dataset.end = ''
        else delete row.dataset.end
      },
      { root: row, threshold: 0.99 },
    )
    observer.observe(last)
    return () => observer.disconnect()
  }, [])
  return (
    // The row's line under the tabs and what goes at its end (the post's Drafts, specs/submit-form-layout SF-10).
    <div className="flex items-center gap-2 border-b">
      {/* Six formats do not fit a phone in every language: the row scrolls sideways, as Reddit's
          (specs/poll-create PL-01b). 4px of room around, given back by the margin: the focus ring
          and the chosen one's line (1px under the row) are not clipped by the scroll. Its height
          is the tabs': shadcn's 32px (h-8) was hidden while nothing clipped the 40px tabs. */}
      <TabsList
        ref={list}
        variant="line"
        aria-label={t('label')}
        className="-m-1 scroll-row h-auto min-w-0 flex-1 justify-start gap-1 p-1 group-data-horizontal/tabs:h-auto"
      >
        {/* First, as the prototype's; Text stays the one chosen on arrival. Only its text, no
          title (specs/thoughts TH-03). */}
        <TabsTrigger value="THOUGHT" className={FORMAT}>
          <QuoteIcon aria-hidden />
          {t('thought')}
        </TabsTrigger>
        <TabsTrigger value="TEXT" className={FORMAT}>
          <AlignLeftIcon aria-hidden />
          {t('text')}
        </TabsTrigger>
        <TabsTrigger value="LINK" className={FORMAT}>
          <LinkIcon aria-hidden />
          {t('link')}
        </TabsTrigger>
        <TabsTrigger value="IMAGE" className={FORMAT}>
          <ImageIcon aria-hidden />
          {t('image')}
        </TabsTrigger>
        {/* A poll, the icon of its card's badge (specs/poll-create PL-01). */}
        <TabsTrigger value="POLL" className={FORMAT}>
          <ChartBarIcon aria-hidden />
          {t('poll')}
        </TabsTrigger>
        <TabsTrigger value="THESIS" className={FORMAT}>
          <TargetIcon aria-hidden />
          {t('thesis')}
        </TabsTrigger>
      </TabsList>
      {trailing}
    </div>
  )
}
