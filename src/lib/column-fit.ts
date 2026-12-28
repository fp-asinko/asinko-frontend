/** One list of the column, in its order of priority (specs/sidebar-priority design § 3). */
export type FitSection = {
  /** Items it has. */
  total: number
  min: number
  max: number
  /** Height of one item, and of the gap between two. */
  row: number
  gap: number
}

/** Height of `count` items of a list, plus its "more" row while some item is left out. */
function cost(list: FitSection, count: number, moreRow: number) {
  const items = count > 0 ? count * list.row + (count - 1) * list.gap : 0
  return items + (count < list.total ? moreRow : 0)
}

/**
 * How many items each list shows in `room` px (specs/sidebar-priority SP-03 to SP-05): its
 * minimum first, then what is left, in order: the first list up to its maximum or until one more
 * does not fit, then the next. Without room even for the minimums, the minimums (the column
 * scrolls, specs/sidebar-fill SF-04).
 */
export function fitCounts(lists: FitSection[], room: number, moreRow: number): number[] {
  const counts = lists.map((list) => Math.min(list.min, list.total))
  let left = room - lists.reduce((sum, list, i) => sum + cost(list, counts[i]!, moreRow), 0)
  lists.forEach((list, i) => {
    let count = counts[i]!
    while (count < Math.min(list.max, list.total)) {
      // The last item takes the "more" row away: it can cost less than the others.
      const extra = cost(list, count + 1, moreRow) - cost(list, count, moreRow)
      if (extra > left) break
      left -= extra
      count++
    }
    counts[i] = count
  })
  return counts
}
