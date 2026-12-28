// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { fitCounts, type FitSection } from './column-fit'

// The column's rows (specs/sidebar-fill design § 3): a group 50, a person 40, an asset 32, gap 2.
const MORE = 28
const groups = (total: number): FitSection => ({ total, min: 3, max: 10, row: 50, gap: 2 })
const people = (total: number): FitSection => ({ total, min: 3, max: 6, row: 40, gap: 2 })
const assets = (total: number): FitSection => ({ total, min: 3, max: 8, row: 32, gap: 2 })

/** Room for exactly these counts. */
function room(lists: FitSection[], counts: number[]) {
  return lists.reduce((sum, list, i) => {
    const count = counts[i]!
    const items = count > 0 ? count * list.row + (count - 1) * list.gap : 0
    return sum + items + (count < list.total ? MORE : 0)
  }, 0)
}

describe('fitCounts (specs/sidebar-priority)', () => {
  const lists = [groups(20), people(20), assets(20)]

  it('shows the minimums when nothing more fits, even without room for them (SF-04)', () => {
    expect(fitCounts(lists, 0, MORE)).toEqual([3, 3, 3])
    expect(fitCounts(lists, room(lists, [3, 3, 3]), MORE)).toEqual([3, 3, 3])
  })

  it('gives what is left to groups first, up to 10 (SP-03)', () => {
    expect(fitCounts(lists, room(lists, [7, 3, 3]), MORE)).toEqual([7, 3, 3])
    expect(fitCounts(lists, room(lists, [10, 3, 3]), MORE)).toEqual([10, 3, 3])
  })

  it('then to people up to 6, then to assets up to 8 (SP-03)', () => {
    expect(fitCounts(lists, room(lists, [10, 5, 3]), MORE)).toEqual([10, 5, 3])
    expect(fitCounts(lists, room(lists, [10, 6, 8]), MORE)).toEqual([10, 6, 8])
    expect(fitCounts(lists, 10_000, MORE)).toEqual([10, 6, 8])
  })

  it('uses a gap too short for a group on a lower row (SP-03)', () => {
    // 45px left: no group (52), but a person (42).
    expect(fitCounts(lists, room(lists, [3, 3, 3]) + 45, MORE)).toEqual([3, 4, 3])
  })

  it('lets a short list give its place to the next one', () => {
    const few = [groups(2), people(20), assets(20)]
    expect(fitCounts(few, room(few, [2, 6, 3]), MORE)).toEqual([2, 6, 3])
  })

  it('drops the "more" row with the last item, so it can fit when the one before did not (SP-05)', () => {
    const four = [groups(4), people(3), assets(3)]
    // Three groups and "more" take 150 + 4 + 28; all four take 206: 24 px more, not 52.
    expect(fitCounts(four, room(four, [4, 3, 3]), MORE)).toEqual([4, 3, 3])
  })

  it('shows an empty list as empty', () => {
    expect(fitCounts([groups(0), people(0), assets(1)], 500, MORE)).toEqual([0, 0, 1])
  })
})
