'use client'

import { SendHorizontalIcon } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { useId, useState, type KeyboardEvent } from 'react'
import { cn } from '@/lib/utils'
import { MESSAGE_MAX_LENGTH } from '../schemas/message.schema'

/** The counter shows from here (DM-18). */
const COUNTER_FROM = MESSAGE_MAX_LENGTH - 200

/**
 * The field to write and Send (DM-18): Enter sends and Shift+Enter breaks the line; empty, blank or
 * over 2000 never sends. 16px text, so iOS never zooms in.
 */
export function MessageComposer({
  name,
  onSend,
  focusOnMount = false,
}: {
  /** "@maria", for the field's name. */
  name: string
  onSend: (body: string) => void
  focusOnMount?: boolean
}) {
  const t = useTranslations('directMessages.composer')
  const [body, setBody] = useState('')
  const counter = useId()
  const length = body.length
  const over = length > MESSAGE_MAX_LENGTH
  const ready = body.trim().length > 0 && !over

  function submit() {
    if (!ready) return
    onSend(body)
    setBody('')
  }

  function onKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key !== 'Enter' || event.shiftKey || event.nativeEvent.isComposing) return
    event.preventDefault()
    submit()
  }

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault()
        submit()
      }}
      className="flex items-end gap-2 border-t p-2"
    >
      <div className="flex min-w-0 flex-1 flex-col">
        <textarea
          aria-label={t('label', { name })}
          aria-describedby={length >= COUNTER_FROM ? counter : undefined}
          aria-invalid={over || undefined}
          placeholder={t('placeholder')}
          value={body}
          rows={1}
          // eslint-disable-next-line jsx-a11y/no-autofocus -- opened toward someone to write to them (DM-27)
          autoFocus={focusOnMount}
          onChange={(event) => setBody(event.target.value)}
          onKeyDown={onKeyDown}
          className={cn(
            'field-sizing-content max-h-32 min-h-10 resize-none rounded-2xl bg-surface px-3 py-2 text-base outline-none focus-visible:ring-3 focus-visible:ring-ring/50',
            over && 'ring-2 ring-destructive',
          )}
        />
        {length >= COUNTER_FROM && (
          <span
            id={counter}
            aria-live="polite"
            className={cn(
              'px-3 pt-1 type-caption',
              over ? 'text-destructive' : 'text-muted-foreground',
            )}
          >
            {over
              ? t('over', { count: length - MESSAGE_MAX_LENGTH })
              : t('left', { count: MESSAGE_MAX_LENGTH - length })}
          </span>
        )}
      </div>
      <button
        type="submit"
        disabled={!ready}
        className="inline-flex size-10 shrink-0 tap items-center justify-center rounded-full bg-primary text-primary-foreground outline-none focus-visible:ring-3 focus-visible:ring-ring/50 disabled:opacity-40"
      >
        <SendHorizontalIcon aria-hidden className="size-4.5" />
        <span className="sr-only">{t('send')}</span>
      </button>
    </form>
  )
}
