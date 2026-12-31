'use client'

import { ArrowDownIcon, BanIcon, EllipsisIcon, ShieldAlertIcon } from 'lucide-react'
import { useFormatter, useTranslations } from 'next-intl'
import { Fragment, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { UserAvatar } from '@/components/molecules/user-avatar'
import { notify } from '@/components/organisms/toaster/notify'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Skeleton } from '@/components/ui/skeleton'
import { Link } from '@/i18n/navigation'
import { closeMessages, rememberBlocked } from '@/lib/messages/messages-store'
import { cn } from '@/lib/utils'
import {
  acceptMessageRequest,
  blockFromMessages,
  declineMessageRequest,
} from '../actions/requests.action'
import { CLOSING_ERRORS, useConversation, type ConversationMode } from '../hooks/use-conversation'
import { messagesErrorKey } from '../lib/error-text'
import type { ConversationPerson } from '../messages.types'
import { ConfirmDialog } from './confirm-dialog'
import { MessageBubble } from './message-bubble'
import { MessageComposer } from './message-composer'

const PILL =
  'inline-flex h-9 tap items-center justify-center rounded-full px-4 type-action outline-none focus-visible:ring-3 focus-visible:ring-ring/50 aria-disabled:opacity-60'

/** Close to the end: new messages scroll it there; farther up, a "New messages" button does. */
const NEAR_END_PX = 80

/** Today, Yesterday or the date: the separator of each day (design.md § 5). */
function useDay() {
  const t = useTranslations('directMessages.conversation')
  const format = useFormatter()
  return (at: string) => {
    const date = new Date(at)
    const today = new Date()
    const yesterday = new Date(today)
    yesterday.setDate(today.getDate() - 1)
    if (date.toDateString() === today.toDateString()) return t('today')
    if (date.toDateString() === yesterday.toDateString()) return t('yesterday')
    return format.dateTime(date, { day: 'numeric', month: 'long', year: 'numeric' })
  }
}

/**
 * One conversation (DM-12 to DM-28): who, the anti-scam notice, the messages and, below, the
 * composer, a request's buttons or why one cannot write.
 */
const CONVERSATION_SKELETON = [
  { width: 'w-3/5', mine: false },
  { width: 'w-2/5', mine: false },
  { width: 'w-1/2', mine: true },
  { width: 'w-3/5', mine: false },
  { width: 'w-2/5', mine: true },
] as const

export function ConversationView({
  mode,
  back,
  close,
  onGone,
  onLeft,
}: {
  mode: ConversationMode
  /** The window's back and close buttons, on the same row as who it is with. */
  back: ReactNode
  close: ReactNode
  /** Back to the inbox, after a 404 (the conversation is no longer there). */
  onGone: () => void
  /** Declined or blocked: back to the inbox or the requests, with a toast. */
  onLeft: (message: string) => void
}) {
  const t = useTranslations('directMessages')
  const day = useDay()
  const state = useConversation(mode)
  const { conversation, items, status } = state
  const list = useRef<HTMLDivElement>(null)
  const log = useRef<HTMLDivElement>(null)
  const [confirming, setConfirming] = useState<'block' | 'decline' | null>(null)
  const [working, setWorking] = useState(false)
  const [newBelow, setNewBelow] = useState(false)
  const [actionError, setActionError] = useState<string | null>(null)
  const firstScroll = useRef(true)
  const keepFromBottom = useRef<number | null>(null)
  const lastId = useRef<string | null>(null)

  const person: ConversationPerson | null =
    conversation?.other ??
    (mode.kind === 'new'
      ? {
          id: mode.target.userId,
          username: mode.target.username,
          displayName: mode.target.displayName,
          avatarUrl: mode.target.avatarUrl,
        }
      : null)
  const username = person?.username ?? null
  const name = username ? `@${username}` : t('inbox.deleted')
  const request = conversation?.request ?? null
  const mutual = conversation?.mutual ?? false
  const errorText = (key: string) => t(messagesErrorKey(key), { username: username ?? '' })

  // The view stays where the reader is (DM-13, DM-15): at the end on opening, in place when older
  // ones come above, and at the end for new ones only if the reader was there.
  useLayoutEffect(() => {
    const box = list.current
    if (!box) return
    const last = items.at(-1)?.id ?? null
    if (keepFromBottom.current !== null) {
      box.scrollTop = box.scrollHeight - keepFromBottom.current
      keepFromBottom.current = null
      // The button went away with the last page: the focus stays in the conversation (WCAG 2.4.3).
      if (!state.hasOlder && document.activeElement === document.body) log.current?.focus()
    } else if (firstScroll.current && items.length > 0) {
      box.scrollTop = box.scrollHeight
      firstScroll.current = false
    } else if (last !== lastId.current && lastId.current !== null) {
      const mine = items.at(-1)?.mine
      const nearEnd = box.scrollHeight - box.scrollTop - box.clientHeight < NEAR_END_PX * 3
      if (mine || nearEnd) box.scrollTop = box.scrollHeight
      else setNewBelow(true)
    }
    lastId.current = last
  }, [items, state.hasOlder])

  useEffect(() => {
    if (status === 'gone') onGone()
  }, [status, onGone])

  function loadOlder() {
    const box = list.current
    if (box) keepFromBottom.current = box.scrollHeight - box.scrollTop
    void state.loadOlder()
  }

  function onScroll() {
    const box = list.current
    if (!box) return
    if (box.scrollTop < 40 && state.hasOlder && state.olderState === 'idle') loadOlder()
    if (box.scrollHeight - box.scrollTop - box.clientHeight < NEAR_END_PX) setNewBelow(false)
  }

  async function act(kind: 'accept' | 'decline' | 'block') {
    if (working || !conversation) return
    setWorking(true)
    setActionError(null)
    if (kind === 'accept') {
      const result = await acceptMessageRequest(conversation.id)
      setWorking(false)
      if (result.ok) state.setConversation(result.data)
      else if (result.error === 'api.errors.NOT_FOUND') onLeft(t('request.gone'))
      else setActionError(result.error)
      return
    }
    const result =
      kind === 'decline'
        ? await declineMessageRequest(conversation.id)
        : await blockFromMessages(conversation.other.id)
    setWorking(false)
    setConfirming(null)
    // "New message" leaves them out from now on (specs/message-compose DNM-2).
    if (kind === 'block' && result.ok) rememberBlocked(conversation.other.id)
    if (result.ok || (kind === 'decline' && result.error === 'api.errors.NOT_FOUND')) {
      onLeft(
        kind === 'decline'
          ? t(result.ok ? 'request.declined' : 'request.gone')
          : t('block.done', { username: username ?? '' }),
      )
    } else {
      notify({ message: errorText(result.error), kind: 'error' })
    }
  }

  if (status === 'loading' || status === 'gone') {
    return (
      <>
        <div className="flex items-center justify-between border-b px-2 py-2">
          {back}
          {close}
        </div>
        <div aria-busy className="flex flex-1 flex-col justify-end gap-2 p-4">
          <span className="sr-only">{t('window.loading')}</span>
          {/* Bubbles of different widths, from both sides, at the bottom like the messages. */}
          {CONVERSATION_SKELETON.map((each, index) => (
            <Skeleton
              key={index}
              aria-hidden
              className={cn('h-9 rounded-2xl bg-muted', each.width, each.mine && 'self-end')}
            />
          ))}
        </div>
        <div aria-hidden className="border-t p-3">
          <Skeleton className="h-10 rounded-full bg-muted" />
        </div>
      </>
    )
  }
  if (status === 'error') {
    return (
      <>
        <div className="flex items-center justify-between border-b px-2 py-2">
          {back}
          {close}
        </div>
        <div className="flex flex-1 flex-col items-center justify-center gap-3 p-6 text-center">
          <p className="type-ui font-bold">{t('conversation.errorTitle')}</p>
          <button
            type="button"
            onClick={state.reload}
            className={`${PILL} bg-muted hover:bg-muted-hover`}
          >
            {t('inbox.retry')}
          </button>
        </div>
      </>
    )
  }

  const pendingSent =
    request === 'sent' && items.some((each) => each.mine && each.status === 'sent')
  const deleted = person !== null && person.username === null
  const closedBy = deleted ? 'api.errors.RECIPIENT_UNAVAILABLE' : state.closedBy
  const closedText = closedBy ? errorText(closedBy) : null
  const failedSoft = items.find(
    (each) => each.status === 'failed' && each.error && !CLOSING_ERRORS.has(each.error),
  )

  return (
    <>
      {/* Who: their profile, and the "⋯" with Block (DM-12). */}
      <div className="flex items-center gap-1.5 border-b px-2 py-2">
        {back}
        {username ? (
          <Link
            href={`/user/${username}`}
            onClick={() => closeMessages()}
            className="flex min-w-0 flex-1 items-center gap-2 rounded-md outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
          >
            <UserAvatar name={username} imageUrl={person?.avatarUrl} size="sm" />
            <span className="truncate type-ui font-semibold">{name}</span>
          </Link>
        ) : (
          <span className="flex min-w-0 flex-1 items-center gap-2">
            <UserAvatar name="?" size="sm" tone="neutral" />
            <span className="truncate type-ui font-semibold text-muted-foreground">{name}</span>
          </span>
        )}
        {conversation && !deleted && (
          <DropdownMenu>
            <DropdownMenuTrigger className="inline-flex size-8 tap items-center justify-center rounded-full outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50">
              <EllipsisIcon aria-hidden className="size-4.5" />
              <span className="sr-only">{t('conversation.more')}</span>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-48 p-1.5">
              <DropdownMenuItem
                className="min-h-10 gap-3 px-2.5 type-ui [&_svg]:size-4.5 [&_svg]:text-muted-foreground"
                onClick={() => setConfirming('block')}
              >
                <BanIcon aria-hidden />
                {t('conversation.block')}
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        )}
        {close}
      </div>

      {/* DM-17: not a mutual contact. */}
      {/* DM-27: someone new, who may not follow you. */}
      {!conversation && mode.kind === 'new' && (
        <p className="flex items-start gap-2 border-b bg-surface px-3 py-2 type-meta text-muted-foreground">
          <ShieldAlertIcon aria-hidden className="mt-0.5 size-4 shrink-0" />
          <span>{t('conversation.newRequest', { username: username ?? '' })}</span>
        </p>
      )}
      {conversation && !mutual && !deleted && (
        <p className="flex items-start gap-2 border-b bg-surface px-3 py-2 type-meta text-muted-foreground">
          <ShieldAlertIcon aria-hidden className="mt-0.5 size-4 shrink-0" />
          <span>{t('conversation.notMutual')}</span>
        </p>
      )}

      <div className="relative flex min-h-0 flex-1 flex-col">
        <div
          ref={list}
          onScroll={onScroll}
          className="flex min-h-0 flex-1 flex-col overflow-y-auto"
        >
          {state.hasOlder && (
            <div
              className="flex flex-col items-center gap-1 pt-3"
              aria-busy={state.olderState === 'loading'}
            >
              <button
                type="button"
                onClick={loadOlder}
                aria-disabled={state.olderState === 'loading' || undefined}
                className={`${PILL} h-8 bg-muted hover:bg-muted-hover`}
              >
                {t('conversation.older')}
              </button>
              {state.olderState === 'error' && (
                <p role="status" className="type-meta text-destructive">
                  {t('conversation.olderError')}
                </p>
              )}
            </div>
          )}
          <div
            ref={log}
            role="log"
            tabIndex={-1}
            aria-label={t('conversation.log', { name })}
            className="mt-auto flex flex-col gap-2 p-3"
          >
            {items.length === 0 && username && (
              <p className="py-6 text-center type-small text-muted-foreground">
                {t('conversation.empty', { username })}
              </p>
            )}
            {items.map((item, index) => {
              const previous = items[index - 1]
              const newDay =
                !previous ||
                new Date(previous.at).toDateString() !== new Date(item.at).toDateString()
              return (
                <Fragment key={item.id}>
                  {newDay && (
                    <p className="py-1 text-center type-caption font-semibold text-muted-foreground">
                      {day(item.at)}
                    </p>
                  )}
                  <MessageBubble item={item} senderName={name} onRetry={state.retry} />
                </Fragment>
              )
            })}
          </div>
        </div>
        {newBelow && (
          <button
            type="button"
            onClick={() => {
              const box = list.current
              if (box) box.scrollTop = box.scrollHeight
              setNewBelow(false)
            }}
            className={`${PILL} absolute bottom-2 left-1/2 h-8 -translate-x-1/2 gap-1.5 border border-background bg-primary text-primary-foreground`}
          >
            <ArrowDownIcon aria-hidden className="size-4" />
            {t('conversation.newMessages')}
          </button>
        )}
      </div>

      {/* Below: a request's answer (DM-22), why one cannot write (DM-20, DM-21, DM-25), or the
          composer (DM-18). */}
      {request === 'received' ? (
        // As Instagram: what accepting means, then three equal buttons, the answer last (DM-22).
        <div className="flex flex-col gap-3 border-t px-3 pt-3 pb-3 text-center">
          <div className="flex flex-col gap-0.5">
            <p className="type-ui font-semibold">
              {t('request.question', { username: username ?? '' })}
            </p>
            <p className="type-meta text-muted-foreground">
              {t('request.explain', { username: username ?? '' })}
            </p>
          </div>
          {actionError && (
            <p role="alert" className="type-meta text-destructive">
              {errorText(actionError)}
            </p>
          )}
          <div className="grid grid-cols-3 gap-2">
            <button
              type="button"
              onClick={() => setConfirming('block')}
              className={`${PILL} bg-muted px-2 whitespace-nowrap text-destructive hover:bg-muted-hover`}
            >
              {t('conversation.block')}
            </button>
            <button
              type="button"
              onClick={() => setConfirming('decline')}
              className={`${PILL} bg-muted px-2 whitespace-nowrap hover:bg-muted-hover`}
            >
              {t('request.decline')}
            </button>
            <button
              type="button"
              onClick={() => void act('accept')}
              aria-disabled={working || undefined}
              className={`${PILL} bg-primary px-2 whitespace-nowrap text-primary-foreground hover:bg-primary/85`}
            >
              {t('request.accept')}
            </button>
          </div>
        </div>
      ) : closedText || pendingSent ? (
        <p role="status" className="border-t px-3 py-3 type-small text-muted-foreground">
          {closedText ?? t('conversation.pendingSent', { username: username ?? '' })}
        </p>
      ) : (
        <>
          {failedSoft?.error && (
            <p role="alert" className="px-3 pt-2 type-meta text-destructive">
              {errorText(failedSoft.error)}
            </p>
          )}
          <MessageComposer name={name} onSend={state.send} focusOnMount={mode.kind === 'new'} />
        </>
      )}

      <ConfirmDialog
        open={confirming !== null}
        title={
          confirming === 'decline'
            ? t('request.declineTitle', { username: username ?? '' })
            : t('block.title', { username: username ?? '' })
        }
        body={
          confirming === 'decline'
            ? t('request.declineBody', { username: username ?? '' })
            : t('block.body', { username: username ?? '' })
        }
        confirm={confirming === 'decline' ? t('request.declineConfirm') : t('block.confirm')}
        cancel={confirming === 'decline' ? t('request.cancel') : t('block.cancel')}
        pending={working}
        onConfirm={() => void act(confirming ?? 'block')}
        onClose={() => setConfirming(null)}
      />
    </>
  )
}
