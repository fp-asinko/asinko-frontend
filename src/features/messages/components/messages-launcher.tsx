'use client'

import { MessageCircleIcon } from 'lucide-react'
import dynamic from 'next/dynamic'
import { useTranslations } from 'next-intl'
import { useEffect, useSyncExternalStore } from 'react'
import { navLinkVariants } from '@/components/molecules/nav-link'
// By its path: the shell's index would bring it all along (seo.md).
import { UnreadBadgeView } from '@/components/organisms/app-shell/unread-badge'
import { usePathname } from '@/i18n/navigation'
import {
  closeMessages,
  getMessagesState,
  openMessages,
  refreshMessagesUnread,
  SERVER_STATE,
  startMessagesPolling,
  subscribeMessages,
} from '@/lib/messages/messages-store'
import { cn } from '@/lib/utils'

// The window and its code come on the first open (DM-31).
const MessagesWindow = dynamic(
  () => import('./messages-window').then((module) => module.MessagesWindow),
  { ssr: false },
)

/**
 * The messages icon of the top bar (specs/direct-messages DM-01 to DM-03), with how many
 * conversations wait. The bar has two, one per size; only `hostsWindow` mounts the window, in a
 * portal, so the other size's hidden bar never hides it.
 */
export function MessagesLauncher({ hostsWindow = false }: { hostsWindow?: boolean }) {
  const t = useTranslations('common.nav')
  const pathname = usePathname()
  const { open, requested, unread } = useSyncExternalStore(
    subscribeMessages,
    getMessagesState,
    () => SERVER_STATE,
  )

  useEffect(() => startMessagesPolling(), [])
  useEffect(() => void refreshMessagesUnread(), [pathname])

  return (
    <>
      <button
        type="button"
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={() => (open ? closeMessages() : openMessages())}
        className={cn(navLinkVariants({ variant: 'icon', active: open }), 'relative')}
      >
        <span aria-hidden>
          <MessageCircleIcon />
        </span>
        <span className="sr-only">{t('messages')}</span>
        <UnreadBadgeView count={unread?.count ?? 0} />
      </button>
      {hostsWindow && requested && <MessagesWindow />}
    </>
  )
}
