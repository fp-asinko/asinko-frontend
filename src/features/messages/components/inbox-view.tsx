'use client'

import { ChevronRightIcon, MessageCircleIcon } from 'lucide-react'
import { useFormatter, useTranslations } from 'next-intl'
import { useCallback, useEffect, useRef, useState, useTransition } from 'react'
import { UserAvatar } from '@/components/molecules/user-avatar'
import { EmptyState } from '@/components/organisms/empty-state'
import { Skeleton } from '@/components/ui/skeleton'
import { cn } from '@/lib/utils'
import { loadInbox, loadRequests } from '../actions/inbox.action'
import type { Conversation } from '../messages.types'

type List = 'inbox' | 'requests'

/** The time of the last message: the hour today, the day before (DM-08). */
function useWhen() {
  const format = useFormatter()
  return (at: string | null) => {
    if (!at) return ''
    const date = new Date(at)
    const today = new Date().toDateString() === date.toDateString()
    return today
      ? format.dateTime(date, { hour: 'numeric', minute: '2-digit' })
      : format.dateTime(date, { day: 'numeric', month: 'short' })
  }
}

/**
 * The inbox, or the requests received (DM-08 to DM-11): newest first, 20 a page. `version`
 * changes when the number in the bar does, and the list is asked again.
 */
export function InboxView({
  list,
  requests,
  version,
  selected,
  onOpen,
  onRequests,
  onCompose,
}: {
  list: List
  /** Requests waiting, for the entry above the inbox (DM-10). */
  requests: number
  version: string
  /** The conversation open beside the list, with two panes (DM-04). */
  selected?: string
  onOpen: (conversation: Conversation) => void
  onRequests: () => void
  /** "New message", offered by an empty inbox too (specs/message-compose NM-03). */
  onCompose?: () => void
}) {
  const t = useTranslations('directMessages.inbox')
  const tWindow = useTranslations('directMessages.window')
  const tCompose = useTranslations('directMessages.compose')
  const when = useWhen()
  const [items, setItems] = useState<Conversation[] | null>(null)
  const [next, setNext] = useState<string | null>(null)
  const [failed, setFailed] = useState(false)
  const [moreFailed, setMoreFailed] = useState(false)
  const [pending, startTransition] = useTransition()
  const [attempt, setAttempt] = useState(0)
  const rowsRef = useRef<HTMLUListElement>(null)
  // After "Load more", the focus goes to the first new row: the button may be gone (WCAG 2.4.3).
  const focusFrom = useRef<number | null>(null)

  const load = useCallback(
    (cursor?: string) => (list === 'inbox' ? loadInbox(cursor) : loadRequests(cursor)),
    [list],
  )

  useEffect(() => {
    let current = true
    void load().then((result) => {
      if (!current) return
      if (!result.ok) {
        setFailed(true)
        return
      }
      setFailed(false)
      setItems(result.data.items)
      setNext(result.data.nextCursor)
    })
    return () => {
      current = false
    }
  }, [load, version, attempt])

  function loadMore() {
    if (!next) return
    setMoreFailed(false)
    startTransition(async () => {
      const result = await load(next)
      if (!result.ok) {
        setMoreFailed(true)
        return
      }
      focusFrom.current = items?.length ?? 0
      setItems((current) => [...(current ?? []), ...result.data.items])
      setNext(result.data.nextCursor)
    })
  }

  useEffect(() => {
    if (focusFrom.current === null) return
    const rows = rowsRef.current?.querySelectorAll<HTMLButtonElement>(':scope > li > button')
    rows?.[focusFrom.current]?.focus()
    focusFrom.current = null
  }, [items])

  if (failed && !items) {
    return (
      <EmptyState
        size="section"
        title={t('errorTitle')}
        action={
          <button
            type="button"
            onClick={() => setAttempt((n) => n + 1)}
            className="inline-flex h-9 tap items-center rounded-full bg-muted px-4 type-action outline-none hover:bg-muted-hover focus-visible:ring-3 focus-visible:ring-ring/50"
          >
            {t('retry')}
          </button>
        }
      />
    )
  }
  if (!items) {
    return (
      <div aria-busy className="flex flex-col">
        <span role="status" className="sr-only">
          {tWindow('loading')}
        </span>
        {/* The shape of a row: avatar, name with its time and the last message. */}
        {[0, 1, 2, 3].map((each) => (
          <div key={each} aria-hidden className="flex items-center gap-3 px-4 py-2.5">
            <Skeleton className="size-9 shrink-0 rounded-full bg-muted" />
            <div className="flex min-w-0 flex-1 flex-col gap-2">
              <div className="flex items-center justify-between gap-2">
                <Skeleton className="h-3.5 w-24 bg-muted" />
                <Skeleton className="h-3 w-10 bg-muted" />
              </div>
              <Skeleton className="h-3 w-4/5 bg-muted" />
            </div>
          </div>
        ))}
      </div>
    )
  }

  return (
    <div className="flex flex-col">
      {list === 'inbox' && requests > 0 && (
        <button
          type="button"
          onClick={onRequests}
          className="flex items-center gap-3 border-b px-4 py-3 text-left outline-none hover:bg-surface focus-visible:bg-surface focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:ring-inset"
        >
          <span className="flex-1 type-ui font-semibold">{t('requests')}</span>
          <span className="type-meta text-muted-foreground">
            {t('requestsCount', { count: requests })}
          </span>
          <ChevronRightIcon aria-hidden className="size-4 text-muted-foreground" />
        </button>
      )}
      {items.length === 0 ? (
        <EmptyState
          size="section"
          icon={<MessageCircleIcon />}
          title={t(list === 'inbox' ? 'emptyTitle' : 'noRequestsTitle')}
          description={t(list === 'inbox' ? 'emptyBody' : 'noRequestsBody')}
          action={
            list === 'inbox' && onCompose ? (
              <button
                type="button"
                onClick={onCompose}
                className="inline-flex h-9 tap items-center rounded-full bg-muted px-4 type-action outline-none hover:bg-muted-hover focus-visible:ring-3 focus-visible:ring-ring/50"
              >
                {tCompose('button')}
              </button>
            ) : undefined
          }
        />
      ) : (
        <ul ref={rowsRef} className="flex flex-col">
          {items.map((each) => {
            const name = each.other.username ? `@${each.other.username}` : t('deleted')
            const preview = each.lastMessage
              ? each.lastMessage.mine
                ? t('you', { text: each.lastMessage.body })
                : each.lastMessage.body
              : ''
            const time = when(each.lastAt)
            return (
              <li key={each.id}>
                <button
                  type="button"
                  onClick={() => onOpen(each)}
                  aria-current={each.id === selected || undefined}
                  className="flex w-full items-center gap-3 px-4 py-2.5 text-left outline-none hover:bg-surface focus-visible:bg-surface focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:ring-inset aria-[current=true]:bg-muted"
                >
                  <UserAvatar
                    name={each.other.username ?? '?'}
                    imageUrl={each.other.avatarUrl}
                    size="md"
                    tone={each.other.username ? 'identity' : 'neutral'}
                  />
                  <span className="flex min-w-0 flex-1 flex-col">
                    <span className="flex items-baseline gap-2">
                      <span
                        className={cn(
                          'truncate type-ui',
                          each.unread > 0 ? 'font-bold' : 'font-semibold',
                        )}
                      >
                        {name}
                      </span>{' '}
                      <span className="ml-auto shrink-0 type-meta text-muted-foreground">
                        {time}
                      </span>
                    </span>{' '}
                    <span className="flex items-center gap-2">
                      <span
                        className={cn(
                          'truncate type-small',
                          each.unread > 0 ? 'text-foreground' : 'text-muted-foreground',
                        )}
                      >
                        {preview}
                      </span>
                      {each.request === 'sent' && (
                        <span className="ml-auto shrink-0 rounded-full bg-muted px-2 type-caption font-semibold">
                          {t('pending')}
                        </span>
                      )}
                      {each.unread > 0 && (
                        <>
                          <span
                            aria-hidden
                            className="ml-auto size-2 shrink-0 rounded-full bg-primary"
                          />
                          <span className="sr-only">{t('unread')}</span>
                        </>
                      )}
                    </span>
                  </span>
                </button>
              </li>
            )
          })}
        </ul>
      )}
      {next && (
        <div className="flex flex-col items-center gap-1 p-3">
          <button
            type="button"
            onClick={loadMore}
            aria-disabled={pending || undefined}
            className="inline-flex h-9 tap items-center rounded-full bg-muted px-4 type-action outline-none hover:bg-muted-hover focus-visible:ring-3 focus-visible:ring-ring/50 aria-disabled:opacity-60"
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
