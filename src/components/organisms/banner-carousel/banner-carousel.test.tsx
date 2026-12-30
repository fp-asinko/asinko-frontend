import { act, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { BANNER_INTERVAL_MS, BannerCarousel } from './banner-carousel'

function renderCarousel() {
  return render(
    <BannerCarousel
      label="Announcements"
      slides={['Tokens', 'Duels', 'Live'].map((name) => (
        <p key={name}>{name}</p>
      ))}
    />,
  )
}

/** The slide that shows: the one not inert. */
const shown = () =>
  screen.getAllByRole('group', { hidden: true }).filter((slide) => !slide.hasAttribute('inert'))

function reduced(matches: boolean) {
  vi.stubGlobal(
    'matchMedia',
    vi.fn(() => ({ matches, addEventListener() {}, removeEventListener() {} })),
  )
}

describe('BannerCarousel (specs/promo-carousel)', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    reduced(false)
  })
  afterEach(() => {
    vi.useRealTimers()
    vi.unstubAllGlobals()
  })

  it('is a carousel region without controls, one slide shown, the others out of reach (PC-06, PC-09)', () => {
    renderCarousel()
    expect(screen.getByRole('region', { name: 'Announcements' })).toHaveAttribute(
      'aria-roledescription',
      'carousel',
    )
    expect(screen.queryByRole('button')).toBeNull()
    expect(shown()).toHaveLength(1)
    expect(shown()[0]).toHaveTextContent('Tokens')
  })

  it('turns to the next every 6 seconds, sliding in, and back to the first (PC-04, PC-05)', () => {
    renderCarousel()
    expect(shown()[0]!.className).not.toContain('animate-promo-in')
    act(() => vi.advanceTimersByTime(BANNER_INTERVAL_MS))
    expect(shown()[0]).toHaveTextContent('Duels')
    expect(shown()[0]!.className).toContain('animate-promo-in')
    act(() => vi.advanceTimersByTime(BANNER_INTERVAL_MS * 2))
    expect(shown()[0]).toHaveTextContent('Tokens')
  })

  it('holds while the pointer is over it or the focus inside (PC-07)', () => {
    renderCarousel()
    const region = screen.getByRole('region', { name: 'Announcements' })
    fireEvent.pointerEnter(region)
    act(() => vi.advanceTimersByTime(BANNER_INTERVAL_MS * 2))
    expect(shown()[0]).toHaveTextContent('Tokens')
    fireEvent.pointerLeave(region)
    act(() => vi.advanceTimersByTime(BANNER_INTERVAL_MS))
    expect(shown()[0]).toHaveTextContent('Duels')

    fireEvent.focus(region)
    act(() => vi.advanceTimersByTime(BANNER_INTERVAL_MS * 2))
    expect(shown()[0]).toHaveTextContent('Duels')
  })

  it('never moves with reduced motion (PC-08)', () => {
    reduced(true)
    renderCarousel()
    act(() => vi.advanceTimersByTime(BANNER_INTERVAL_MS * 3))
    expect(shown()[0]).toHaveTextContent('Tokens')
  })
})
