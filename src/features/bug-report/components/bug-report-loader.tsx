'use client'

import dynamic from 'next/dynamic'
import { createContext, useContext, type ComponentProps } from 'react'
import { arriving } from '@/components/molecules/arriving'
import { ACTIONS_BAR } from '@/components/molecules/field-styles'
import { Skeleton } from '@/components/ui/skeleton'

/** Whether the email field comes: the skeleton gets no props from next/dynamic, so a context. */
const AskEmail = createContext(false)

/**
 * The form's outline, so nothing jumps when it arrives (CLS): the numbered answers, the email
 * without a session, the line of what is sent and the actions bar, at their measured heights.
 */
export function FormSkeleton() {
  const askEmail = useContext(AskEmail)
  return (
    <div aria-hidden data-testid="bug-report-skeleton" className="flex flex-col gap-6">
      <Skeleton className="h-45.5 rounded-2xl" />
      <Skeleton className="h-31 rounded-2xl" />
      {askEmail && (
        <Skeleton data-testid="bug-report-skeleton-email" className="h-25.5 rounded-2xl" />
      )}
      <Skeleton className="-mt-2 h-9 w-3/4 rounded-sm md:h-4.5" />
      <div className={ACTIONS_BAR}>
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
