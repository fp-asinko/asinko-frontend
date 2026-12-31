'use client'

import dynamic from 'next/dynamic'
import { arriving } from '@/components/molecules/arriving'
import { Skeleton } from '@/components/ui/skeleton'

/** The form's outline: two answers and the button, so nothing jumps when it arrives (CLS). */
function FormSkeleton() {
  return (
    <div aria-hidden className="flex flex-col gap-4">
      <Skeleton className="h-41 rounded-2xl" />
      <Skeleton className="h-33 rounded-2xl" />
      <Skeleton className="h-4 w-3/4 rounded-sm" />
      <div className="flex justify-end">
        <Skeleton className="h-11 w-28 rounded-full" />
      </div>
    </div>
  )
}

/** The bug report form, loaded after the page (specs/beta BT-22): it brings zod and react-hook-form. */
export const BugReportLoader = dynamic(
  () => import('./bug-report-form').then((mod) => arriving(mod.BugReportForm)),
  { ssr: false, loading: FormSkeleton },
)
