// @vitest-environment node
import { readFileSync } from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'

// H-04 (home spec): every text/background pair of the theme meets WCAG AA (4.5:1 text, 3:1 non-text),
// in light and dark. Reads the real tokens from globals.css.
const css = readFileSync(path.resolve(import.meta.dirname, '../app/globals.css'), 'utf8')

type Rgba = [number, number, number, number]

function readBlock(selector: string): Record<string, string> {
  const start = css.indexOf(`${selector} {`)
  const body = css.slice(start, css.indexOf('}', start))
  const vars: Record<string, string> = {}
  for (const match of body.matchAll(/--([\w-]+):\s*([^;]+);/g)) {
    vars[match[1] as string] = (match[2] as string).replace(/\/\*.*?\*\//g, '').trim()
  }
  return vars
}

const light = readBlock(':root')
const THEMES = { light, dark: { ...light, ...readBlock('.dark') } }

function resolve(theme: Record<string, string>, token: string): string {
  let value = theme[token]
  for (let depth = 0; value?.startsWith('var(') && depth < 10; depth++) {
    value = theme[value.slice(6, -1)]
  }
  if (!value) throw new Error(`Unknown token --${token}`)
  return value
}

function parseColor(value: string): Rgba {
  const hex = /^#([0-9a-f]{6})$/i.exec(value)
  if (hex) {
    const n = parseInt(hex[1] as string, 16)
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255, 1]
  }
  const rgb = /^rgb\((\d+) (\d+) (\d+)(?: \/ ([\d.]+))?\)$/.exec(value)
  if (rgb) return [Number(rgb[1]), Number(rgb[2]), Number(rgb[3]), Number(rgb[4] ?? 1)]
  throw new Error(`Unsupported color format: ${value}`)
}

function composite([r, g, b, a]: Rgba, [br, bg, bb]: Rgba): Rgba {
  return [r * a + br * (1 - a), g * a + bg * (1 - a), b * a + bb * (1 - a), 1]
}

function luminance([r, g, b]: Rgba): number {
  const channel = (c: number) => {
    const s = c / 255
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4
  }
  return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b)
}

function contrast(theme: Record<string, string>, fg: string, bg: string): number {
  const background = parseColor(resolve(theme, bg))
  const foreground = composite(parseColor(resolve(theme, fg)), background)
  const [light, dark] = [luminance(foreground), luminance(background)].sort((a, b) => b - a)
  return ((light as number) + 0.05) / ((dark as number) + 0.05)
}

const AVATARS = [0, 1, 2, 3, 4, 5, 6, 7]

const TEXT_PAIRS: Array<[string, string]> = [
  ['foreground', 'background'],
  ['card-foreground', 'card'],
  ['popover-foreground', 'popover'],
  ['foreground', 'surface'],
  ['muted-foreground', 'background'],
  ['muted-foreground', 'surface'],
  ['muted-foreground', 'muted'],
  // Gray pills on hover (HR-09).
  ['muted-foreground', 'muted-hover'],
  ['foreground', 'muted-hover'],
  ['primary', 'background'],
  ['primary-foreground', 'primary'],
  ['secondary-foreground', 'secondary'],
  ['accent-foreground', 'accent'],
  ['destructive', 'card'],
  ['destructive', 'popover'],
  // A refused widget's message, on its gray row (specs/edit-widgets-style EW-03).
  ['destructive', 'surface'],
  ['destructive', 'muted'],
  // Green text goes on white surfaces (cards, tiles), not on --surface.
  ['success', 'card'],
  ['bearish', 'card'],
  // A thesis's percent beside its target, small on the ticket's gray (specs/thesis-ticket).
  ['bullish-text', 'surface'],
  ['bearish', 'surface'],
  ['sidebar-foreground', 'sidebar'],
  // Mentions in blue while writing (MA-12): in the box (card) and in the window (popover).
  ['mention', 'background'],
  ['mention', 'card'],
  ['mention', 'popover'],
  // Feed cards (FC-12): initials on the lighter stop of each avatar gradient, and accuracy.
  ...AVATARS.map((n): [string, string] => [`avatar-${n}-foreground`, `avatar-${n}`]),
  ...AVATARS.map((n): [string, string] => [`avatar-${n}-foreground`, `avatar-${n}-to`]),
  ['accuracy-high-foreground', 'accuracy-high'],
  ['accuracy-mid-foreground', 'accuracy-mid'],
  ['accuracy-low-foreground', 'accuracy-low'],
  // The Season Tokens banner's button (specs/season-tokens-banner ST-06).
  ['brand-dot-foreground', 'brand-dot'],
  // The onboarding's "?" on the sepia (specs/onboarding R3-12).
  ['hint-ink', 'hint-light'],
  ['hint-ink', 'hint-dark'],
]

// Non-text: icons, separators, focus rings and borders of active inputs (3:1).
const NON_TEXT_PAIRS: Array<[string, string]> = [
  ['ring', 'background'],
  ['faint', 'background'],
  ['faint', 'surface'],
  ['interesting', 'card'],
  ['bullish', 'card'],
  ['brand-dot', 'background'],
  // The banner's blue button and hexagon on its dark card in the dark theme (specs/season-tokens-banner).
  ['brand-dot', 'surface'],
  ['input', 'card'],
  // LevelBars' rising scale (TC-25): the filled bars on the form's card.
  ...[1, 2, 3, 4].map((n): [string, string] => [`level-${n}`, 'card']),
  // A thesis's target on its ticket: large text (24px, 800), 3:1 (specs/thesis-ticket TK-05).
  ['bullish', 'surface'],
  ['bearish', 'surface'],
]

describe.each(Object.entries(THEMES))('%s theme tokens', (_name, theme) => {
  it.each(TEXT_PAIRS)('text --%s on --%s reaches 4.5:1', (fg, bg) => {
    expect(contrast(theme, fg, bg)).toBeGreaterThanOrEqual(4.5)
  })

  // FC-13: identity colors never reuse the price up/down colors (polls are monochrome, § 13).
  it('keeps avatar colors apart from --bullish and --bearish', () => {
    const meaning = [resolve(theme, 'bullish'), resolve(theme, 'bearish')].map((c) =>
      c.toLowerCase(),
    )
    const colors = AVATARS.flatMap((n) => [`avatar-${n}`, `avatar-${n}-to`]).map((token) =>
      resolve(theme, token).toLowerCase(),
    )
    for (const color of colors) expect(meaning).not.toContain(color)
  })

  it.each(NON_TEXT_PAIRS)('UI --%s on --%s reaches 3:1', (fg, bg) => {
    expect(contrast(theme, fg, bg)).toBeGreaterThanOrEqual(3)
  })
})

// specs/season-tokens-banner ST-06: in the light theme the banner's card is --primary (nearly black),
// so its blue button and hexagon must stand out from it; in the dark one it is --surface (above).
describe('Season Tokens banner', () => {
  it("keeps --brand-dot at 3:1 on the light theme's --primary card", () => {
    expect(contrast(THEMES.light, 'brand-dot', 'primary')).toBeGreaterThanOrEqual(3)
  })
})

// specs/sidebar-toggle SL-05: the open left column's shadow, the second exception to "no shadows".
describe('rail shadow', () => {
  it('exists in both themes, with a darker one of its own in dark', () => {
    expect(light['rail-shadow']).toMatch(/^4px 0 16px -8px rgb\(/)
    expect(readBlock('.dark')['rail-shadow']).toBeDefined()
    expect(readBlock('.dark')['rail-shadow']).not.toBe(light['rail-shadow'])
    expect(css).toContain('--shadow-rail: var(--rail-shadow);')
  })
})
