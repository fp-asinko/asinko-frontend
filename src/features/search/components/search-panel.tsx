'use client'

import { ClockIcon, SearchIcon, XIcon } from 'lucide-react'
import { useLocale, useTranslations } from 'next-intl'
import { useEffect, useMemo, useRef, useState, type KeyboardEvent } from 'react'
import { UserAvatar } from '@/components/molecules/user-avatar'
import { useAuthGate } from '@/components/organisms/auth-gate'
import { Skeleton } from '@/components/ui/skeleton'
import {
  Combobox,
  ComboboxCollection,
  ComboboxGroup,
  ComboboxInput,
  ComboboxItem,
  ComboboxLabel,
  ComboboxList,
  ComboboxStatus,
} from '@/components/ui/combobox'
import { getPathname, useRouter } from '@/i18n/navigation'
import type { Locale } from '@/i18n/routing'
import { cn } from '@/lib/utils'
import { previewSearchAction } from '../actions/preview-search.action'
import { parsePrefix, type PreviewScope } from '../lib/prefix'
import {
  GUEST_OWNER,
  claimRecents,
  clearRecents,
  readRecents,
  removeRecent,
  saveRecent,
  type Recent,
} from '../lib/recents'
import { searchPath } from '../lib/search-path'
import type { Hit, SearchHits } from '../search.types'
import { HitRow, hitColorKey, hitHandle, hitImage } from './hit-rows'

/** Typing rests this long before the preview goes out (SR-06). */
const SEARCH_DELAY = 200

type Row =
  | { id: string; kind: 'hit'; hit: Hit; href: string }
  | { id: string; kind: 'posts'; q: string; href: string }
  | { id: string; kind: 'recent'; recent: Recent; href: string }

type Section = { value: 'assets' | 'groups' | 'users' | 'posts' | 'recent'; items: Row[] }

type Preview = { text: string; hits: SearchHits | null; failed: boolean }

/** A recent of an entity opened from the preview, with its avatar (SR-14). */
function recentOf(hit: Hit): Recent {
  return {
    kind: hit.kind,
    label: hitHandle(hit),
    href: hit.href,
    avatarUrl: hitImage(hit),
    colorKey: hitColorKey(hit),
  }
}

/** The exact match Enter opens with a prefix (SR-10): $ a symbol, # a slug, @ a username. */
function exactMatch(hits: SearchHits, scope: PreviewScope, q: string): Hit | undefined {
  const same = (value: string) => value.toLowerCase() === q.toLowerCase()
  if (scope === 'asset') return hits.assets.find((each) => same(each.symbol))
  if (scope === 'community') return hits.groups.find((each) => same(each.slug))
  return hits.users.find((each) => same(each.username))
}

/**
 * The search's panel (specs/search SR-02 to SR-16): the field, the preview while typing and the
 * recents while empty, as Reddit's. A combobox with its list always inline (Base UI): the arrows
 * walk the rows while the text stays in the field. `onDone` closes the panel or the full screen.
 */
export function SearchPanel({
  initialText = '',
  onDone,
  onEscape,
  className,
  listClassName,
  leading,
  navigate = 'push',
}: {
  initialText?: string
  /** A row was chosen: whoever opened the panel closes it (SR-13). */
  onDone: () => void
  /** Esc with the list already hidden (SR-04): the panel gives the focus back. */
  onEscape?: () => void
  className?: string
  listClassName?: string
  /** Before the field: the full screen's "Back". */
  leading?: React.ReactNode
  /** `replace` over the full screen's own history entry (SR-05): Back never lands on it again. */
  navigate?: 'push' | 'replace'
}) {
  const t = useTranslations('search')
  const locale = useLocale() as Locale
  const router = useRouter()
  const field = useRef<HTMLInputElement>(null)
  const [text, setText] = useState(initialText)
  const [preview, setPreview] = useState<Preview | null>(null)
  const [recents, setRecents] = useState<Recent[]>([])
  const [listOpen, setListOpen] = useState(true)
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  const asked = useRef(0)
  const highlighted = useRef<Row | undefined>(undefined)

  // Whose recents to show: another account's or the guest's are emptied first (2026-12-09).
  const { signedIn, viewerName } = useAuthGate()
  const owner = signedIn ? `@${viewerName ?? ''}` : GUEST_OWNER

  // Read after mounting: the browser's storage is not there on the server (SR-16).
  useEffect(() => {
    claimRecents(owner)
    // eslint-disable-next-line react-hooks/set-state-in-effect -- localStorage only exists here
    setRecents(readRecents())
  }, [owner])
  useEffect(() => () => clearTimeout(timer.current), [])
  // The field takes the focus when the panel opens (SR-05: the phone's keyboard too).
  useEffect(() => {
    field.current?.focus()
  }, [])

  function ask(next: string) {
    if (parsePrefix(next).q) return schedule(next)
    clearTimeout(timer.current)
    asked.current++
    setPreview(null)
  }

  /** The preview after the pause; an answer older than the last question is dropped. */
  function schedule(next: string) {
    clearTimeout(timer.current)
    timer.current = setTimeout(async () => {
      const id = ++asked.current
      const result = await previewSearchAction(next)
      // A newer search went out meanwhile: this answer is stale (SR-08).
      if (id !== asked.current) return
      setPreview({ text: next, hits: result.ok ? result.data : null, failed: !result.ok })
    }, SEARCH_DELAY)
  }

  // What was typed on the launcher before the panel arrived (design § 4).
  useEffect(() => {
    if (parsePrefix(initialText).q) schedule(initialText)
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only the first text
  }, [])

  const { scope, q } = parsePrefix(text)
  const sections = useMemo<Section[]>(() => {
    if (!text.trim()) {
      return recents.length
        ? [
            {
              value: 'recent',
              items: recents.map((recent) => ({
                id: `recent:${recent.kind}:${recent.label}`,
                kind: 'recent',
                recent,
                href: recent.href ?? searchPath(locale, { q: recent.label }),
              })),
            },
          ]
        : []
    }
    if (!q) return []
    const hits = preview?.hits
    const rows = (list: Hit[]): Row[] =>
      list.map((hit) => ({ id: `${hit.kind}:${hitHandle(hit)}`, kind: 'hit', hit, href: hit.href }))
    const found: Section[] = hits
      ? [
          { value: 'assets', items: rows(hits.assets) },
          { value: 'groups', items: rows(hits.groups) },
          { value: 'users', items: rows(hits.users) },
        ]
      : []
    return [
      ...found.filter((section) => section.items.length > 0),
      // Always last, even while loading or after a failure (SR-07, SR-11).
      {
        value: 'posts',
        items: [{ id: 'posts', kind: 'posts', q, href: searchPath(locale, { q, type: 'posts' }) }],
      },
    ]
  }, [text, q, preview, recents, locale])

  function go(href: string, recent: Recent) {
    setRecents(saveRecent(recent))
    onDone()
    router[navigate](href)
  }

  function choose(row: Row) {
    if (row.kind === 'hit') go(row.href, recentOf(row.hit))
    else if (row.kind === 'posts') go(row.href, { kind: 'query', label: row.q })
    else go(row.href, row.recent)
  }

  /** Enter without a highlighted row (SR-10). */
  function enter() {
    if (!q) return
    const hits = preview && preview.text === text ? preview.hits : null
    const match = scope && hits ? exactMatch(hits, scope, q) : undefined
    if (match?.kind === 'asset') {
      go(searchPath(locale, { asset: match.symbol }), recentOf(match))
    } else if (match) {
      go(match.href, recentOf(match))
    } else {
      go(searchPath(locale, { q }), { kind: 'query', label: q })
    }
  }

  function onKeyDown(
    event: KeyboardEvent<HTMLInputElement> & { preventBaseUIHandler?: () => void },
  ) {
    // Enter opens the highlighted row, or resolves the text without one (SR-10).
    if (event.key === 'Enter') {
      event.preventDefault()
      event.preventBaseUIHandler?.()
      if (highlighted.current) choose(highlighted.current)
      else enter()
    }
    // Delete removes the highlighted recent: its × is only for the pointer (SR-15).
    if (event.key === 'Delete' && highlighted.current?.kind === 'recent') {
      event.preventDefault()
      setRecents(removeRecent(highlighted.current.recent))
    }
    if (event.key === 'Escape') {
      event.preventDefault()
      event.preventBaseUIHandler?.()
      if (listOpen) setListOpen(false)
      else onEscape?.()
    }
  }

  const loading = q !== '' && (preview === null || preview.text !== text) && !preview?.failed
  const hits = preview?.hits
  const status = !q
    ? ''
    : preview === null
      ? t('searching')
      : preview.failed
        ? t('failed')
        : hits
          ? t('announce', {
              assets: hits.assets.length,
              groups: hits.groups.length,
              users: hits.users.length,
            })
          : ''

  const label: Record<Section['value'], string> = {
    assets: t('sections.assets'),
    groups: t('sections.groups'),
    users: t('sections.users'),
    posts: t('sections.posts'),
    recent: t('sections.recent'),
  }

  return (
    <div className={cn('flex min-h-0 flex-col', className)}>
      <Combobox
        inline
        open
        items={sections}
        filter={null}
        value={null}
        onItemHighlighted={(row: Row | undefined) => {
          highlighted.current = row
        }}
        itemToStringLabel={(row: Row) => row.id}
        isItemEqualToValue={(a: Row, b: Row) => a.id === b.id}
        inputValue={text}
        onInputValueChange={(next, details) => {
          if (details.reason !== 'input-change' && details.reason !== 'input-clear') return
          setText(next)
          setListOpen(true)
          ask(next)
        }}
      >
        <div className="flex items-center gap-1">
          {leading}
          <ComboboxInput
            ref={field}
            showTrigger={false}
            placeholder={t('placeholder')}
            aria-label={t('label')}
            onKeyDown={onKeyDown}
            onClick={() => setListOpen(true)}
            className="h-10 min-w-0 flex-1 rounded-full border-transparent bg-surface px-2 has-[[data-slot=input-group-control]:focus-visible]:border-foreground/60 has-[[data-slot=input-group-control]:focus-visible]:ring-0 [&_input]:text-base"
          >
            <SearchIcon
              aria-hidden
              className="order-first ml-2 size-4 shrink-0 text-muted-foreground"
            />
            {text && (
              <button
                type="button"
                aria-label={t('clear')}
                onClick={() => {
                  setText('')
                  setPreview(null)
                  asked.current++
                  setListOpen(true)
                  field.current?.focus()
                }}
                className="mr-1 inline-flex size-8 shrink-0 tap items-center justify-center rounded-full text-muted-foreground outline-none hover:bg-muted hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 [&_svg]:size-4"
              >
                <XIcon aria-hidden />
              </button>
            )}
          </ComboboxInput>
        </div>

        <div hidden={!listOpen} className={cn('min-h-0 overflow-y-auto', listClassName)}>
          <ComboboxStatus className="sr-only">{status}</ComboboxStatus>
          {!text.trim() && recents.length === 0 && (
            <p className="px-3 py-3 type-meta text-muted-foreground">{t('empty')}</p>
          )}
          {text.trim() && !q && scope && (
            <p className="px-3 py-3 type-meta text-muted-foreground">{t(`prefix.${scope}`)}</p>
          )}
          {q && preview?.failed && preview.text === text && (
            // Said once: the status announces it (no role="alert" too).
            <p className="px-3 pt-3 type-meta text-muted-foreground">{t('failed')}</p>
          )}
          {loading && preview === null && <PreviewSkeleton />}
          {q &&
            hits &&
            preview?.text === text &&
            !hits.assets.length &&
            !hits.groups.length &&
            !hits.users.length && (
              <p className="px-3 pt-3 type-meta text-muted-foreground">{t('noMatches')}</p>
            )}
          <ComboboxList className="max-h-none p-1">
            {(section: Section) => (
              <ComboboxGroup key={section.value} items={section.items} className="py-1">
                {section.value !== 'posts' && (
                  <ComboboxLabel className="type-section text-muted-foreground">
                    {label[section.value]}
                  </ComboboxLabel>
                )}
                <ComboboxCollection>
                  {(row: Row) => (
                    <ComboboxItem
                      key={row.id}
                      value={row}
                      // A real link: ctrl or ⌘ opens it in a tab. Base UI gives it its content.
                      // eslint-disable-next-line jsx-a11y/anchor-has-content -- filled by render
                      render={<a href={getPathname({ href: row.href, locale })} />}
                      onClick={(event) => {
                        // With ctrl or ⌘ the link opens a tab and the panel stays (design § 5);
                        // otherwise the panel navigates and keeps the recent. Enter: onKeyDown.
                        if (event.ctrlKey || event.metaKey || event.shiftKey) return
                        event.preventDefault()
                        choose(row)
                      }}
                      className="min-h-11 gap-3 rounded-lg px-2 pr-2"
                    >
                      <RowContent
                        row={row}
                        onRemove={(recent) => setRecents(removeRecent(recent))}
                      />
                    </ComboboxItem>
                  )}
                </ComboboxCollection>
              </ComboboxGroup>
            )}
          </ComboboxList>
          {!text.trim() && recents.length > 0 && (
            <button
              type="button"
              onClick={() => {
                setRecents(clearRecents())
                field.current?.focus()
              }}
              className="mx-3 mb-2 tap rounded-full px-2 py-1 type-action text-muted-foreground outline-none hover:bg-muted hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50"
            >
              {t('clearRecent')}
            </button>
          )}
        </div>
      </Combobox>
    </div>
  )
}

function RowContent({ row, onRemove }: { row: Row; onRemove: (recent: Recent) => void }) {
  const t = useTranslations('search')
  if (row.kind === 'hit') return <HitRow hit={row.hit} />
  if (row.kind === 'posts') {
    return (
      <>
        <span className="flex size-7 shrink-0 items-center justify-center text-muted-foreground">
          <SearchIcon aria-hidden className="size-4" />
        </span>
        <span className="min-w-0 truncate type-small">{t('inPosts', { q: row.q })}</span>
      </>
    )
  }
  const { recent } = row
  return (
    <>
      {recent.kind === 'query' ? (
        <span className="flex size-7 shrink-0 items-center justify-center text-muted-foreground">
          <ClockIcon aria-hidden className="size-4" />
        </span>
      ) : (
        <UserAvatar
          name={recent.label}
          colorKey={recent.colorKey ?? recent.label}
          imageUrl={recent.avatarUrl ?? null}
          size="sm"
          className={cn('shrink-0', recent.kind !== 'user' && 'rounded-md')}
        />
      )}
      <span className="min-w-0 flex-1 truncate type-small">{recent.label}</span>
      {/* The keyboard removes it with Delete, said in the option's name (SR-15); this × is for the
          pointer only: a button inside an option would be a control inside a control. */}
      <span className="sr-only">{t('removeHint')}</span>
      <span
        aria-hidden
        title={t('removeRecent', { label: recent.label })}
        onPointerDown={(event) => event.stopPropagation()}
        onClick={(event) => {
          event.preventDefault()
          event.stopPropagation()
          onRemove(recent)
        }}
        className="inline-flex size-8 shrink-0 tap items-center justify-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground [&_svg]:size-4"
      >
        <XIcon />
      </span>
    </>
  )
}

/** Rows' shape while the first answer comes (SR-11). */
function PreviewSkeleton() {
  return (
    <div aria-hidden className="flex flex-col gap-3 px-3 py-3">
      {[0, 1, 2].map((each) => (
        <div key={each} className="flex items-center gap-3">
          <Skeleton className="size-7 rounded-md" />
          <Skeleton className="h-3 w-1/2" />
        </div>
      ))}
    </div>
  )
}
