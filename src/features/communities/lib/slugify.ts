import { SLUG_MAX } from '../schemas/create-group.schema'

/**
 * A group's handle from its name (specs/backend-answer-1223 Q2): without accents, in CamelCase.
 * Each run of letters and digits is a word; its first letter goes up and the rest stays as written
 * ("Dividendos LatAm!" → "DividendosLatAm"). Leading digits move to the end, since a handle starts
 * with a letter ("2024 picks" → "Picks2024"). Cut at 30. Without a letter, '' (typed by hand).
 */
export function slugify(name: string): string {
  const words = name
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .split(/[^A-Za-z0-9]+/)
    .filter(Boolean)
  const first = words.findIndex((word) => /^[A-Za-z]/.test(word))
  if (first === -1) return ''
  const ordered = [...words.slice(first), ...words.slice(0, first)]
  return ordered
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join('')
    .slice(0, SLUG_MAX)
}

/** Endings for a taken handle (CG-19, Q3): a number, the year, or "Hub", stuck on. */
const ENDINGS = ['2', String(new Date().getFullYear()), 'Hub']

/**
 * Up to three free-looking alternatives to a taken handle (specs/community-create CG-19): the same
 * handle with an ending, cut so it still fits 30. Only suggestions: each is checked again when
 * chosen.
 */
export function slugAlternatives(slug: string): string[] {
  return ENDINGS.map((ending) => `${slug.slice(0, SLUG_MAX - ending.length)}${ending}`).filter(
    (each) => each !== slug,
  )
}
