'use client'

import { MessageCircleIcon } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { useRef, useState, type ReactNode } from 'react'
import { useAuthGate } from '@/components/organisms/auth-gate'
import { COMMENT_ACTION } from './comment-action'
import { CommentComposer } from './comment-composer'
import type { CommentTarget } from '../feed.types'

/**
 * The actions row of a comment, as Reddit's (specs/comment-threads CT-03): its votes
 * (`children`), "Reply", which opens a box right under it (PC-15), and the rest (`actions`:
 * Share). `lead` sits on the thread's line (⊖). Closing the box, by Cancel or Esc, gives the focus
 * back to "Reply"; sending too, at once, as the box hides then. While it is sent, "Reply" is not
 * expanded and does nothing: the box must be able to come back with the text if it fails. Without
 * a session, the account modal opens instead.
 */
export function CommentReply({
  target,
  commentId,
  lead,
  actions,
  children,
}: {
  /** Where its replies go: a thesis's on the same side (specs/thesis-arguments TA-05). */
  target: CommentTarget
  commentId: string
  lead?: ReactNode
  actions?: ReactNode
  children: ReactNode
}) {
  const t = useTranslations('comments')
  const { requireAccount } = useAuthGate()
  const [open, setOpen] = useState(false)
  // The box hides while its reply is sent (CommentComposer).
  const [sending, setSending] = useState(false)
  const button = useRef<HTMLButtonElement>(null)

  function close() {
    setOpen(false)
    setSending(false)
    button.current?.focus()
  }

  return (
    <>
      <div className="relative flex flex-wrap items-center gap-1">
        {lead}
        {children}
        <button
          ref={button}
          type="button"
          aria-expanded={open && !sending}
          onClick={() => {
            if (sending) return
            if (open) close()
            else if (requireAccount('comment')) setOpen(true)
          }}
          className={COMMENT_ACTION}
        >
          <MessageCircleIcon aria-hidden />
          {t('reply')}
        </button>
        {actions}
      </div>
      {open && (
        // Without room while the box hides, the reply being sent already shown below it.
        <div className="mt-2 has-[form[hidden]]:mt-0">
          <CommentComposer
            target={target}
            parentId={commentId}
            onCancel={close}
            onSent={close}
            onSending={() => {
              setSending(true)
              button.current?.focus()
            }}
            onFailed={() => setSending(false)}
          />
        </div>
      )}
    </>
  )
}
