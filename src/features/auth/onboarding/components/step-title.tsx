'use client'

import { useEffect, useRef } from 'react'

/**
 * A step's title (design § 9): each step is a new address, and a client navigation leaves the focus
 * on the link that is gone, so the title takes it and the screen reader says where it is. It does
 * not scroll the page.
 */
export function StepTitle({ children }: { children: string }) {
  const ref = useRef<HTMLHeadingElement>(null)
  useEffect(() => {
    ref.current?.focus({ preventScroll: true })
  }, [children])
  return (
    <h1 ref={ref} tabIndex={-1} className="type-step-title outline-none">
      {children}
    </h1>
  )
}
