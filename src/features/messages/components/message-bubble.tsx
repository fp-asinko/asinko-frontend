'use client'

import { useFormatter, useTranslations } from 'next-intl'
import { cn } from '@/lib/utils'
import type { ConversationItem } from '../hooks/use-conversation'
import { splitLinks } from '../lib/split-links'

/**
 * One message (DM-13, DM-16, DM-19): ours on the right, theirs on the left, with its time. Its
 * text is text, and only http(s) links are links, with their real host. For a screen reader it
 * says whose it is and when.
 */
export function MessageBubble({
  item,
  senderName,
  onRetry,
}: {
  item: ConversationItem
  /** "@maria", for theirs. */
  senderName: string
  onRetry: (id: string) => void
}) {
  const t = useTranslations('directMessages.conversation')
  const format = useFormatter()
  const time = format.dateTime(new Date(item.at), { hour: 'numeric', minute: '2-digit' })

  return (
    <div className={cn('flex flex-col gap-0.5', item.mine ? 'items-end' : 'items-start')}>
      <div
        className={cn(
          'max-w-4/5 rounded-2xl px-3 py-2 type-post-body wrap-anywhere whitespace-pre-wrap',
          item.mine ? 'bg-primary text-primary-foreground' : 'bg-surface text-foreground',
          item.status === 'sending' && 'opacity-60',
        )}
      >
        <span className="sr-only">
          {t('sender', { name: item.mine ? t('you') : senderName, time })}{' '}
        </span>
        {splitLinks(item.body).map((segment, index) =>
          segment.kind === 'text' ? (
            <span key={index}>{segment.text}</span>
          ) : (
            <a
              key={index}
              href={segment.href}
              target="_blank"
              rel="noopener noreferrer nofollow ugc"
              className="rounded-sm underline underline-offset-2 outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
            >
              {segment.text.length > 60 ? segment.host : segment.text}
            </a>
          ),
        )}
      </div>
      <span
        aria-hidden={item.status === 'sent'}
        className="px-1 type-caption text-muted-foreground"
      >
        {item.status === 'sending' && t('sending')}
        {item.status === 'sent' && time}
        {item.status === 'failed' && (
          <span className="text-destructive">
            {t('failed')}
            {' · '}
            <button
              type="button"
              onClick={() => onRetry(item.id)}
              className="inline-flex min-h-6 items-center px-1 font-semibold underline underline-offset-2 outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
            >
              {t('retry')}
            </button>
          </span>
        )}
      </span>
    </div>
  )
}
