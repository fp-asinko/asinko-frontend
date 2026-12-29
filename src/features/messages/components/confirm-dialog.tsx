'use client'

import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'

/**
 * Asks before declining a request or blocking (DM-24, DM-28; security.md § 7: every destructive
 * action is confirmed). Over the messages window, which stays open behind it.
 */
export function ConfirmDialog({
  open,
  title,
  body,
  confirm,
  cancel,
  pending = false,
  onConfirm,
  onClose,
}: {
  open: boolean
  title: string
  body: string
  confirm: string
  cancel: string
  pending?: boolean
  onConfirm: () => void
  onClose: () => void
}) {
  return (
    <Dialog open={open} onOpenChange={(next) => !next && onClose()}>
      <DialogContent showCloseButton={false} className="sm:max-w-sm">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{body}</DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <DialogClose className="inline-flex h-10 tap items-center justify-center rounded-full bg-muted px-4 type-action outline-none hover:bg-muted-hover focus-visible:ring-3 focus-visible:ring-ring/50">
            {cancel}
          </DialogClose>
          <button
            type="button"
            onClick={onConfirm}
            aria-disabled={pending || undefined}
            className="inline-flex h-10 tap items-center justify-center rounded-full bg-primary px-4 type-action text-primary-foreground outline-none hover:bg-primary/85 focus-visible:ring-3 focus-visible:ring-ring/50 aria-disabled:opacity-60"
          >
            {confirm}
          </button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
