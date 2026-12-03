'use client'

import { createContext, useContext, useState, type ReactNode } from 'react'

/** When everything was marked as read in this page (ISO), and how to say it. */
const ReadScopeContext = createContext<{
  readUpTo: string | null
  setReadUpTo: (at: string | null) => void
}>({ readUpTo: null, setReadUpTo: () => {} })

/**
 * The page's rows and "Mark all as read" (NC-14): a press reads every row there is at once, also
 * the pages loaded after the first. One that arrives later is unread.
 */
export function ReadScope({ children }: { children: ReactNode }) {
  const [readUpTo, setReadUpTo] = useState<string | null>(null)
  return <ReadScopeContext value={{ readUpTo, setReadUpTo }}>{children}</ReadScopeContext>
}

export const useReadScope = () => useContext(ReadScopeContext)
