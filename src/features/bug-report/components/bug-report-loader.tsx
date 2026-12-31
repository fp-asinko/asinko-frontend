'use client'

import dynamic from 'next/dynamic'
import { createContext, useContext, type ComponentProps } from 'react'
import { arriving } from '@/components/molecules/arriving'
import { Skeleton } from '@/components/ui/skeleton'

/** Whether the email field comes: the skeleton gets no props from next/dynamic, so a context. */
const AskEmail = createContext(false)

/**
 * The form's outline, so nothing jumps when it arrives (CLS): the answers, the email without a
 * session, the line of what is sent and the button.
 */
export function FormSkeleton() {
  const askEmail = useContext(AskEmail)
  return (
    <div aria-hidden data-testid="bug-report-skeleton" className="flex flex-col gap-4">
      <Skeleton className="h-47 rounded-2xl" />
      <Skeleton className="h-31 rounded-2xl" />
      {askEmail && (
        <Skeleton data-testid="bug-report-skeleton-email" className="h-26 rounded-2xl" />
      )}
      <Skeleton className="h-4 w-3/4 rounded-sm" />
      <div className="flex justify-end">
        <Skeleton className="h-11 w-28 rounded-full" />
      </div>
    </div>
  )
}

const BugReportForm = dynamic(
  () => import('./bug-report-form').then((mod) => arriving(mod.BugReportForm)),
  { ssr: false, loading: FormSkeleton },
)

/** The bug report form, loaded after the page (specs/beta BT-22): it brings zod and react-hook-form. */
export function BugReportLoader(props: ComponentProps<typeof BugReportForm>) {
  return (
    <AskEmail value={props.askEmail}>
      <BugReportForm {...props} />
    </AskEmail>
  )
}
