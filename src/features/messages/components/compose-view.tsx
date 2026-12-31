'use client'

import { SearchIcon, UsersIcon } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { useEffect, useId, useRef, useState, useTransition, type ReactNode } from 'react'
import { Announce } from '@/components/molecules/announce'
import { EmptyState } from '@/components/organisms/empty-state'
import { Skeleton } from '@/components/ui/skeleton'
import type { MessagesTarget } from '@/lib/messages/messages-store'
import { cn } from '@/lib/utils'
import { loadFollowing, type FollowingResult } from '../actions/following.action'
import { cleanQuery } from '../lib/match-person'
import { PersonRow } from './person-row'
import { PILL } from './pill'

/** Between the last letter and the request, as the other searches (DNM-3). */
export const COMPOSE_DELAY_MS = 200

/**
 * "New message" (specs/message-compose NM-04 to NM-15): a search over the people you follow, the
 * only ones you can write to (DC-08). Choosing someone goes to `onPick`; the window opens their
 * conversation, the existing one or a new one.
 */
export function ComposeView({
  back,
  close,
  onPick,
}: {
  /** With one pane, back to the inbox; with two, none. */
  back: ReactNode
  close: ReactNode
  onPick: (person: MessagesTarget) => void
}) {
  const t = useTranslations('directMessages.compose')
  const regionId = useId()
  const [text, setText] = useState('')
  const [term, setTerm] = useState('')
  const [result, setResult] = useState<FollowingResult | null>(null)
  const [failed, setFailed] = useState(false)
  // What the last answer was for: until it is the current one, a request is on its way.
  const [answered, setAnswered] = useState<string | null>(null)
  const [moreFailed, setMoreFailed] = useState(false)
  const [attempt, setAttempt] = useState(0)
  const [pending, startTransition] = useTransition()
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  // Only the answer to the last request is drawn: an old one never covers a new one (NM-07).
  const asked = useRef(0)
  const rowsRef = useRef<HTMLUListElement>(null)
  const focusFrom = useRef<number | null>(null)

  useEffect(() => {
    const id = ++asked.current
    void loadFollowing({ q: term }).then(
      (answer) => {
        if (id !== asked.current) return
        setAnswered(`${attempt}:${term}`)
        if (!answer.ok) {
          setFailed(true)
          return
        }
        setFailed(false)
        setMoreFailed(false)
        setResult(answer.data)
      },
      () => {
        // The action itself failed (the connection dropped): the error with Try again (NM-14).
        if (id !== asked.current) return
        setAnswered(`${attempt}:${term}`)
        setFailed(true)
      },
    )
  }, [term, attempt])

  useEffect(() => () => clearTimeout(timer.current), [])

  useEffect(() => {
    if (focusFrom.current === null) return
    const rows = rowsRef.current?.querySelectorAll<HTMLButtonElement>(':scope > li > button')
    rows?.[focusFrom.current]?.focus()
    focusFrom.current = null
  }, [result])

  function onType(next: string) {
    setText(next)
    clearTimeout(timer.current)
    timer.current = setTimeout(() => setTerm(cleanQuery(next)), COMPOSE_DELAY_MS)
  }

  function loadMore() {
    const cursor = result?.nextCursor
    if (!cursor || pending) return
    setMoreFailed(false)
    startTransition(async () => {
      const id = asked.current
      const answer = await loadFollowing({ cursor }).catch(() => null)
      if (id !== asked.current) return
      if (!answer?.ok) {
        setMoreFailed(true)
        return
      }
      focusFrom.current = people.length
      setResult((current) =>
        current ? { ...answer.data, items: [...current.items, ...answer.data.items] } : answer.data,
      )
    })
  }

  const searching = answered !== `${attempt}:${term}`
  // Nobody blocked comes: blocking unfollows both ways in the backend (DNM-2).
  const people = result?.items ?? []
  // Nobody followed: the search would lead nowhere (NM-12).
  const followsNobody =
    !failed && result !== null && term === '' && people.length === 0 && !result.nextCursor
  const noMatch = !failed && !searching && result !== null && term !== '' && people.length === 0

  const header = (
    <div className="flex items-center gap-1.5 border-b px-2 py-2">
      {back}
      <h2 className="flex-1 truncate px-1.5 py-1.5 type-post-title">{t('title')}</h2>
      {close}
    </div>
  )

  let body: ReactNode
  if (failed) {
    body = (
      <EmptyState
        size="section"
        title={t('errorTitle')}
        action={
          <button type="button" onClick={() => setAttempt((n) => n + 1)} className={PILL}>
            {t('retry')}
          </button>
        }
      />
    )
  } else if (!result) {
    body = (
      <div aria-busy className="flex flex-col">
        <span className="sr-only">{t('loading')}</span>
        {/* The shape of a row: the photo, the name and the handle (NM-11). */}
        {[0, 1, 2].map((each) => (
          <div key={each} aria-hidden className="flex items-center gap-3 px-4 py-2">
            <Skeleton className="size-9 shrink-0 rounded-full" />
            <div className="flex min-w-0 flex-1 flex-col gap-2">
              <Skeleton className="h-3.5 w-28" />
              <Skeleton className="h-3 w-20" />
            </div>
          </div>
        ))}
      </div>
    )
  } else if (followsNobody) {
    body = (
      <EmptyState
        size="section"
        icon={<UsersIcon />}
        title={t('noFollowingTitle')}
        description={t('noFollowingBody')}
      />
    )
  } else {
    body = (
      // While a new text is asked, the last list stays, dimmed: it does not jump on each letter.
      <div aria-busy={searching || undefined} className={cn(searching && 'opacity-60')}>
        {noMatch ? (
          <p className="px-4 py-6 text-center type-small text-muted-foreground">
            {t('noMatch', { q: term })}
          </p>
        ) : (
          <ul ref={rowsRef} className="flex flex-col">
            {people.map((each) => (
              <li key={each.userId}>
                <PersonRow person={each} onPick={onPick} />
              </li>
            ))}
          </ul>
        )}
        {result.more && <p className="px-4 py-3 type-meta text-muted-foreground">{t('more')}</p>}
        {result.nextCursor && (
          <div className="flex flex-col items-center gap-1 p-3">
            <button
              type="button"
              onClick={loadMore}
              aria-disabled={pending || undefined}
              className={PILL}
            >
              {t('loadMore')}
            </button>
            {moreFailed && (
              <p role="status" className="type-meta text-destructive">
                {t('loadMoreError')}
              </p>
            )}
          </div>
        )}
      </div>
    )
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      {header}
      {!followsNobody && (
        <form
          role="search"
          onSubmit={(event) => event.preventDefault()}
          className="relative border-b px-3 py-2"
        >
          <SearchIcon
            aria-hidden
            className="pointer-events-none absolute top-1/2 left-6 size-4 -translate-y-1/2 text-muted-foreground"
          />
          <input
            type="search"
            value={text}
            onChange={(event) => onType(event.target.value)}
            // The view opens to search (NM-04).
            // eslint-disable-next-line jsx-a11y/no-autofocus -- the view exists to type a name
            autoFocus
            enterKeyHint="search"
            maxLength={200}
            aria-label={t('searchLabel')}
            placeholder={t('placeholder')}
            // 16px: iOS zooms into smaller fields (design-system.md § Mobile first).
            className="h-11 w-full rounded-full bg-surface pr-3 pl-9 text-base outline-none placeholder:text-muted-foreground focus-visible:ring-3 focus-visible:ring-ring/50"
          />
        </form>
      )}
      <div className="min-h-0 flex-1 overflow-y-auto">{body}</div>
      {/* Says "nobody matches" once; the results are not read on each letter (NM-13). */}
      <p id={regionId} role="status" className="sr-only" />
      {noMatch && <Announce regionId={regionId} text={t('noMatch', { q: term })} />}
    </div>
  )
}
