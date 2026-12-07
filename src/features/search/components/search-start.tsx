'use client'

import dynamic from 'next/dynamic'
import { useRef } from 'react'
import { Skeleton } from '@/components/ui/skeleton'

// The same deferred module as the bars' search (design § 4): importing the panel here would bring
// the combobox to every results page, also those with a text (measured: +56 KB, 2026-12-07).
const SearchSurface = dynamic(
  () => import('./search-surface').then((module) => module.SearchSurface),
  { ssr: false, loading: () => <Skeleton className="h-12 rounded-2xl" /> },
)

/**
 * The results page without a text (specs/search SR-21): the field, focused, with the recents, as
 * the empty panel.
 */
export function SearchStart() {
  const none = useRef<HTMLElement>(null)
  return (
    <SearchSurface mode="page" open initialText="" onOpenChange={() => {}} returnFocusTo={none} />
  )
}
