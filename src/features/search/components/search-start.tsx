'use client'

import { SearchPanel } from './search-panel'

/**
 * The results page without a text (specs/search SR-21): the field, focused, with the recents, as
 * the empty panel. The only page that loads the panel up front.
 */
export function SearchStart() {
  return (
    <div className="rounded-[1.25rem] border bg-background">
      <SearchPanel onDone={() => {}} />
    </div>
  )
}
