'use client'

import { useEffect, useId, useRef, useState } from 'react'
import { PRIMARY_PILL } from './pills'

/**
 * Step 1's Continue (specs/onboarding OB-05): with JavaScript it waits for a topic to be picked,
 * and says so if tapped before (`aria-disabled`, so it stays focusable). Without it, the form goes
 * out empty, which is the same as Skip (design § Paso 1).
 */
export function ContinueButton({
  label,
  hint,
  field,
  initialCount,
}: {
  label: string
  /** What to do, shown when tapped with nothing picked. */
  hint: string
  /** The checkboxes' name. */
  field: string
  initialCount: number
}) {
  const ref = useRef<HTMLButtonElement>(null)
  const hintId = useId()
  const [count, setCount] = useState(initialCount)
  const [hinted, setHinted] = useState(false)
  const blocked = count === 0

  useEffect(() => {
    const form = ref.current?.form
    if (!form) return
    const update = () => {
      const picked = form.querySelectorAll(`input[name="${field}"]:checked`).length
      setCount(picked)
      if (picked > 0) setHinted(false)
    }
    update()
    form.addEventListener('change', update)
    return () => form.removeEventListener('change', update)
  }, [field])

  return (
    <div className="flex flex-col items-end gap-2">
      <button
        ref={ref}
        type="submit"
        aria-disabled={blocked || undefined}
        aria-describedby={hinted ? hintId : undefined}
        onClick={(event) => {
          if (!blocked) return
          event.preventDefault()
          setHinted(true)
        }}
        className={PRIMARY_PILL}
      >
        {label}
      </button>
      <p id={hintId} aria-live="polite" className="type-meta text-muted-foreground">
        {hinted ? hint : null}
      </p>
    </div>
  )
}
