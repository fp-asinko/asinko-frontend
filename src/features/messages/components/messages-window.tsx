'use client'

import { ArrowLeftIcon, XIcon } from 'lucide-react'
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

type View =
  | { kind: 'inbox' }
  | { kind: 'requests' }
  | { kind: 'conversation'; mode: ConversationMode; from: 'inbox' | 'requests' }

const DESKTOP = '(min-width: 768px)'

function subscribeDesktop(listener: () => void) {
  const query = window.matchMedia(DESKTOP)
  query.addEventListener('change', listener)
  return () => query.removeEventListener('change', listener)
}

/** From `md` up the window floats over the page; below, it takes the screen (DM-04, DM-05). */
function useDesktop() {
  return useSyncExternalStore(
    subscribeDesktop,
    () => window.matchMedia(DESKTOP).matches,
    () => true,
  )
}

const ICON_BUTTON =
  'inline-flex size-9 shrink-0 tap items-center justify-center rounded-full outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50 [&_svg]:size-5'

/**
 * The messages window (specs/direct-messages DM-04 to DM-07): the inbox, the requests and one
 * conversation, one at a time. On desktop it floats in the bottom right corner and the page stays
 * usable (`modal={false}`); on a phone it is a full-screen modal.
 */
export function MessagesWindow() {
  const t = useTranslations('directMessages')
  const desktop = useDesktop()
  const { open, target, unread } = useSyncExternalStore(
    subscribeMessages,
    getMessagesState,
    () => SERVER_STATE,
  )
  const [view, setView] = useState<View>({ kind: 'inbox' })
  const finding = useRef<string | null>(null)

  // Opened from a profile's Message (DM-27): their conversation, or a new one.
  useEffect(() => {
    if (!open || !target || finding.current === target.userId) return
    finding.current = target.userId
    void findConversationWith(target.userId).then((result) => {
      takeTarget()
      finding.current = null
      setView({
        kind: 'conversation',
        from: 'inbox',
        mode:
          result.ok && result.data
            ? { kind: 'existing', id: result.data.id }
            : { kind: 'new', target },
      })
    })
  }, [open, target])

  const toList = useCallback((list: 'inbox' | 'requests') => setView({ kind: list }), [])
  const from = view.kind === 'conversation' ? view.from : 'inbox'
  const onGone = useCallback(() => {
    toList(from)
    notify({ message: t('conversation.notFound'), kind: 'info' })
  }, [from, t, toList])
  const onLeft = useCallback(
    (message: string) => {
      toList(from)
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
  const back = (list: 'inbox' | 'requests') => (
    <button type="button" onClick={() => toList(list)} className={ICON_BUTTON}>
      <ArrowLeftIcon aria-hidden />
      <span className="sr-only">{t('window.back')}</span>
    </button>
  )

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next) closeMessages()
      }}
      modal={!desktop}
      disablePointerDismissal={desktop}
    >
      <DialogContent
        showCloseButton={false}
        overlay={desktop ? 'none' : 'default'}
        aria-label={t('window.title')}
        // The store puts the focus back on the button that opened it (DM-07).
        finalFocus={false}
        className={cn(
          'flex translate-x-0 translate-y-0 flex-col gap-0 overflow-hidden p-0 type-ui',
          desktop
            ? // shadow-float: approved exception for the floating window (design-system.md).
              cn(
                'top-auto right-4 bottom-4 left-auto max-h-[min(600px,calc(100dvh-5rem))] w-96 max-w-none border shadow-float sm:max-w-none',
                // The lists take the height of their rows; a conversation keeps the whole height,
                // so the composer doesn't jump while messages load.
                (view.kind === 'conversation' || (target && open)) &&
                  'h-[min(600px,calc(100dvh-5rem))]',
              )
            : 'inset-0 h-dvh w-full max-w-none rounded-none pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)] ring-0 sm:max-w-none',
        )}
      >
        {target && open ? (
          <div aria-busy className="flex flex-1 flex-col">
            <div className="flex justify-end border-b px-2 py-2">{close}</div>
            <span className="sr-only">{t('window.loading')}</span>
          </div>
        ) : view.kind === 'conversation' ? (
          <ConversationView
            key={view.mode.kind === 'existing' ? view.mode.id : view.mode.target.userId}
            mode={view.mode}
            back={back(view.from)}
            close={close}
            onGone={onGone}
            onLeft={onLeft}
          />
        ) : (
          <>
            <div className="flex items-center gap-1.5 border-b px-2 py-2">
              {view.kind === 'requests' && back('inbox')}
              <h2 className="flex-1 truncate px-1.5 type-post-title">
                {view.kind === 'requests' ? t('inbox.requests') : t('window.title')}
              </h2>
              {close}
            </div>
            <div className="min-h-0 flex-1 overflow-y-auto">
              <InboxView
                key={view.kind}
                list={view.kind}
                requests={unread?.requests ?? 0}
                version={unread?.count ?? 0}
                onOpen={(conversation) =>
                  setView({
                    kind: 'conversation',
                    from: view.kind,
                    mode: { kind: 'existing', id: conversation.id },
                  })
                }
                onRequests={() => toList('requests')}
              />
            </div>
          </>
        )}
      </DialogContent>
    </Dialog>
  )
}
