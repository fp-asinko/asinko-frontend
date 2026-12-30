'use client'

import { ArrowLeftIcon, MessageCircleIcon, XIcon } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { notify } from '@/components/organisms/toaster/notify'
import { Dialog, DialogContent } from '@/components/ui/dialog'
import {
  closeMessages,
  getMessagesState,
  SERVER_STATE,
  subscribeMessages,
  takeTarget,
} from '@/lib/messages/messages-store'
import { cn } from '@/lib/utils'
import { findConversationWith } from '../actions/open-conversation-with.action'
import type { ConversationMode } from '../hooks/use-conversation'
import { ConversationView } from './conversation-view'
import { InboxView } from './inbox-view'

type List = 'inbox' | 'requests'
type Open = { mode: ConversationMode; from: List }

/**
 * Two panes from `lg` (the list beside the conversation, like Reddit), one floating pane of the
 * same height from `md`, and the whole screen below (DM-04, DM-05).
 */
type Layout = 'split' | 'single' | 'screen'

const SPLIT = '(min-width: 1024px)'
const FLOATING = '(min-width: 768px)'

function subscribeLayout(listener: () => void) {
  const queries = [window.matchMedia(SPLIT), window.matchMedia(FLOATING)]
  for (const query of queries) query.addEventListener('change', listener)
  return () => {
    for (const query of queries) query.removeEventListener('change', listener)
  }
}

function useLayout(): Layout {
  return useSyncExternalStore(
    subscribeLayout,
    () =>
      window.matchMedia(SPLIT).matches
        ? 'split'
        : window.matchMedia(FLOATING).matches
          ? 'single'
          : 'screen',
    () => 'split',
  )
}

const ICON_BUTTON =
  'inline-flex size-9 shrink-0 tap items-center justify-center rounded-full outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50 [&_svg]:size-5'

// Fixed size, so opening a conversation never resizes the window.
const FLOATING_HEIGHT = 'h-[min(600px,calc(100dvh-5rem))]'

/**
 * The messages window (specs/direct-messages DM-04 to DM-07): the inbox, the requests and a
 * conversation. On desktop it floats in the bottom right corner and the page stays usable
 * (`modal={false}`), with the list and the conversation side by side from `lg`; on a phone it is
 * a full-screen modal that shows one of them at a time.
 */
export function MessagesWindow() {
  const t = useTranslations('directMessages')
  const layout = useLayout()
  const floating = layout !== 'screen'
  const split = layout === 'split'
  const { open, target, unread } = useSyncExternalStore(
    subscribeMessages,
    getMessagesState,
    () => SERVER_STATE,
  )
  const [list, setList] = useState<List>('inbox')
  const [conversation, setConversation] = useState<Open | null>(null)
  // Declined, blocked or gone: the list beside it is asked again.
  const [refresh, setRefresh] = useState(0)
  const finding = useRef<string | null>(null)

  // Opened from a profile's Message (DM-27): their conversation, or a new one.
  useEffect(() => {
    if (!open || !target || finding.current === target.userId) return
    finding.current = target.userId
    void findConversationWith(target.userId).then((result) => {
      takeTarget()
      finding.current = null
      setList('inbox')
      setConversation({
        from: 'inbox',
        mode:
          result.ok && result.data
            ? { kind: 'existing', id: result.data.id }
            : { kind: 'new', target },
      })
    })
  }, [open, target])

  const toList = useCallback((next: List) => {
    setList(next)
    setConversation(null)
  }, [])
  const from = conversation?.from ?? 'inbox'
  const onGone = useCallback(() => {
    toList(from)
    setRefresh((n) => n + 1)
    notify({ message: t('conversation.notFound'), kind: 'info' })
  }, [from, t, toList])
  const onLeft = useCallback(
    (message: string) => {
      toList(from)
      setRefresh((n) => n + 1)
      notify({ message, kind: 'success' })
    },
    [from, toList],
  )

  const close = (
    <button type="button" onClick={() => closeMessages()} className={ICON_BUTTON}>
      <XIcon aria-hidden />
      <span className="sr-only">{t('window.close')}</span>
    </button>
  )
  const back = (to: List) => (
    <button type="button" onClick={() => toList(to)} className={ICON_BUTTON}>
      <ArrowLeftIcon aria-hidden />
      <span className="sr-only">{t('window.back')}</span>
    </button>
  )

  const findingTarget = Boolean(target && open)
  const busy = (
    <div aria-busy className="flex flex-1 flex-col">
      <div className="flex justify-end border-b px-2 py-2">{close}</div>
      <span className="sr-only">{t('window.loading')}</span>
    </div>
  )
  const conversationPane = conversation && (
    <ConversationView
      key={
        conversation.mode.kind === 'existing'
          ? conversation.mode.id
          : conversation.mode.target.userId
      }
      mode={conversation.mode}
      // With two panes the list stays in sight: no way back is needed.
      back={split ? null : back(conversation.from)}
      close={close}
      onGone={onGone}
      onLeft={onLeft}
    />
  )
  const listPane = (
    <>
      <div className="flex items-center gap-1.5 border-b px-2 py-2">
        {list === 'requests' && back('inbox')}
        <h2 className="flex-1 truncate px-1.5 py-1.5 type-post-title">
          {list === 'requests' ? t('inbox.requests') : t('window.title')}
        </h2>
        {!split && close}
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto">
        <InboxView
          key={list}
          list={list}
          requests={unread?.requests ?? 0}
          version={`${unread?.count ?? 0}-${unread?.requests ?? 0}-${refresh}`}
          selected={
            split && conversation?.mode.kind === 'existing' ? conversation.mode.id : undefined
          }
          onOpen={(each) =>
            setConversation({ from: list, mode: { kind: 'existing', id: each.id } })
          }
          onRequests={() => toList('requests')}
        />
      </div>
    </>
  )

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next) closeMessages()
      }}
      modal={!floating}
      disablePointerDismissal={floating}
    >
      <DialogContent
        showCloseButton={false}
        overlay={floating ? 'none' : 'default'}
        aria-label={t('window.title')}
        // The store puts the focus back on the button that opened it (DM-07).
        finalFocus={false}
        className={cn(
          'flex translate-x-0 translate-y-0 gap-0 overflow-hidden p-0 type-ui',
          split ? 'flex-row' : 'flex-col',
          floating
            ? // shadow-float: approved exception for the floating window (design-system.md).
              cn(
                'top-auto right-4 bottom-4 left-auto max-w-none border shadow-float sm:max-w-none',
                FLOATING_HEIGHT,
                split ? 'w-[min(720px,calc(100vw-2rem))]' : 'w-96',
              )
            : 'inset-0 h-dvh w-full max-w-none rounded-none pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)] ring-0 sm:max-w-none',
        )}
      >
        {split ? (
          <>
            <div className="flex w-72 shrink-0 flex-col border-r">{listPane}</div>
            <div className="flex min-w-0 flex-1 flex-col">
              {findingTarget ? (
                busy
              ) : conversationPane ? (
                conversationPane
              ) : (
                <>
                  <div className="flex justify-end px-2 py-2">{close}</div>
                  <div className="flex flex-1 flex-col items-center justify-center gap-1 px-8 pb-16 text-center">
                    <MessageCircleIcon aria-hidden className="mb-2 size-8 text-faint" />
                    <p className="type-ui font-semibold">{t('window.pick')}</p>
                    <p className="type-meta text-muted-foreground">{t('window.pickBody')}</p>
                  </div>
                </>
              )}
            </div>
          </>
        ) : findingTarget ? (
          busy
        ) : (
          (conversationPane ?? listPane)
        )}
      </DialogContent>
    </Dialog>
  )
}
