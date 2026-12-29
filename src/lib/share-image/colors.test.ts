// @vitest-environment node
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { SHARE_COLORS, SHARE_IDENTITY, SHARE_LEVELS } from './colors'

// The light theme: the first :root block of globals.css.
const css = readFileSync(join(process.cwd(), 'src/app/globals.css'), 'utf8')
const root = css.slice(css.indexOf(':root {'), css.indexOf('}', css.indexOf(':root {')))
const token = (name: string) =>
  root.match(new RegExp(`--${name}:\\s*(#[0-9a-f]{6})`, 'i'))?.[1]?.toLowerCase()

describe('share image colors (specs/share-preview SP-03)', () => {
  it('are the light theme tokens of globals.css', () => {
    expect({
      background: token('background'),
      foreground: token('foreground'),
      mutedForeground: token('muted-foreground'),
      surface: token('surface'),
      border: token('border'),
      brandDot: token('brand-dot'),
      avatarForeground: token('avatar-foreground'),
      muted: token('muted'),
      bullish: token('success'),
      bearish: token('destructive'),
      bullishText: token('bullish-text'),
      accuracyHigh: token('accuracy-high'),
      accuracyHighForeground: token('accuracy-high-foreground'),
      accuracyLow: token('accuracy-low'),
      accuracyLowForeground: token('accuracy-low-foreground'),
    }).toEqual(SHARE_COLORS)
  })

  it('carry the four conviction levels (specs/share-cards SC-12)', () => {
    expect([token('level-1'), token('level-2'), token('level-3'), token('brand-dot')]).toEqual([
      ...SHARE_LEVELS,
    ])
    expect(root).toMatch(/--level-4:\s*var\(--brand-dot\)/)
  })

  it('carry the eight identity hues', () => {
    expect(SHARE_IDENTITY.map((_, i) => [token(`avatar-${i}`), token(`avatar-${i}-to`)])).toEqual(
      SHARE_IDENTITY.map((pair) => [...pair]),
    )
  })
})
