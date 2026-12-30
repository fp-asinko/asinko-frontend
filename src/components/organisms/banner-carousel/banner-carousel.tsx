'use client'

import { useEffect, useState, useSyncExternalStore, type ReactNode } from 'react'
import { cn } from '@/lib/utils'

/** How long each banner shows before the next (specs/promo-carousel PC-04). */
export const BANNER_INTERVAL_MS = 6000

const REDUCED = '(prefers-reduced-motion: reduce)'
const subscribe = (change: () => void) => {
  const query = window.matchMedia(REDUCED)
  query.addEventListener('change', change)
  return () => query.removeEventListener('change', change)
}
const reducedNow = () => window.matchMedia(REDUCED).matches
// The server draws the first banner; timers only run in the browser anyway.
const reducedOnServer = () => false

/**
 * Banners that take turns by themselves, with a carousel's movement but no controls
 * (specs/promo-carousel PC-04 to PC-10, Juan 2026-12-30): every 6s the one shown slides out to the
 * left and the next slides in from the right, with a pulse as it lands. It holds while the pointer
 * is over it or the focus inside, and with reduced motion it never moves. All banners share one
 * grid cell: as tall as the tallest, no jump (PC-05). They come drawn (no messages of its own,
 * PC-12); the first shows from the server (PC-10).
 */
export function BannerCarousel({ slides, label }: { slides: ReactNode[]; label: string }) {
  const [current, setCurrent] = useState(0)
  const [held, setHeld] = useState(false)
  // Moved at least once: the first banner does not slide in on load.
  const [moved, setMoved] = useState(false)
  const reduced = useSyncExternalStore(subscribe, reducedNow, reducedOnServer)

  const rotating = !reduced && !held && slides.length > 1
  useEffect(() => {
    if (!rotating) return
    const timer = setInterval(() => {
      setMoved(true)
      setCurrent((index) => (index + 1) % slides.length)
    }, BANNER_INTERVAL_MS)
    return () => clearInterval(timer)
  }, [rotating, slides.length])

  return (
    // Not announced as it turns (PC-09): the banners that do not show are out of reach.
    <section
      aria-label={label}
      aria-roledescription="carousel"
      className="m-3.5 grid overflow-hidden rounded-xl"
      onPointerEnter={() => setHeld(true)}
      onPointerLeave={() => setHeld(false)}
      onFocus={() => setHeld(true)}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setHeld(false)
      }}
    >
      {slides.map((slide, index) => {
        const shown = index === current
        return (
          <div
            key={index}
            role="group"
            aria-roledescription="slide"
            inert={!shown}
            className={cn(
              '[grid-area:1/1] *:h-full',
              shown
                ? moved && 'animate-promo-in'
                : // The one leaving slides out to the left (150ms: leaving is quicker).
                  'invisible -translate-x-full opacity-0 transition-[translate,opacity,visibility] duration-150 ease-out',
            )}
          >
            {slide}
          </div>
        )
      })}
    </section>
  )
}
