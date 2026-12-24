import { act, renderHook } from '@testing-library/react'
import type { ScrollEdges } from './use-scroll-edges'
import { describe, expect, it } from 'vitest'
import { useScrollEdges } from './use-scroll-edges'

/** A box of 100 px showing `height` px of content, scrolled to `top`. */
function box(height: number, top = 0) {
  const element = document.createElement('div')
  Object.defineProperties(element, {
    clientHeight: { value: 100, configurable: true },
    scrollHeight: { value: height, configurable: true },
  })
  element.scrollTop = top
  return element
}

/** The hook, with its ref set on the box as React would. */
function renderBox(element: HTMLElement | null) {
  const hook = renderHook(() => useScrollEdges())
  act(() => hook.result.current[0](element))
  return {
    result: {
      get current(): ScrollEdges {
        return hook.result.current[1]
      },
    },
  }
}

describe('useScrollEdges (specs/edit-windows-light EL-07)', () => {
  it('without scroll, no edge', () => {
    const { result } = renderBox(box(100))
    expect(result.current).toEqual({ top: false, bottom: false })
  })

  it('at the top of a long box, content below only', () => {
    const { result } = renderBox(box(300))
    expect(result.current).toEqual({ top: false, bottom: true })
  })

  it('follows the scroll: in the middle both, at the end the top only', () => {
    const element = box(300)
    const { result } = renderBox(element)
    act(() => {
      element.scrollTop = 100
      element.dispatchEvent(new Event('scroll'))
    })
    expect(result.current).toEqual({ top: true, bottom: true })
    act(() => {
      element.scrollTop = 200
      element.dispatchEvent(new Event('scroll'))
    })
    expect(result.current).toEqual({ top: true, bottom: false })
  })

  it('without a box, no edge', () => {
    const { result } = renderBox(null)
    expect(result.current).toEqual({ top: false, bottom: false })
  })
})
