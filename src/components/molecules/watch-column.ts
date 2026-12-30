import { fitCounts } from '@/lib/column-fit'

const px = (value: string) => parseFloat(value) || 0

/** --ease-out (globals.css): the Web Animations API does not read CSS variables. */
const EASE_OUT = 'cubic-bezier(0.23, 1, 0.32, 1)'

/** The items of the column's lists that show now. */
function shownItems(column: HTMLElement) {
  const items = column.querySelectorAll<HTMLElement>(
    '[data-fit-list] > *, [data-fit-wrap] > *, [data-fit-wrap] > * > li',
  )
  return new Set([...items].filter((item) => item.offsetHeight > 0))
}

/**
 * Shares a size container's height among its lists, in page order (specs/sidebar-priority § 3):
 * minimums first, then the first list, then the next. Lists carry `data-fit-list`,
 * `data-fit-min` and `data-fit-max`; the items left out get `data-cut` (their list hides them and
 * shows its "more"). The space left is the `[data-fit-room]` over its min-height. Then the
 * `data-fit-wrap` list keeps only its whole items. Outside a size container (the phone's panel),
 * each list up to its `data-fit-max`. Loaded after the page (`ColumnFit`): until then, the CSS
 * steps of specs/sidebar-fill. Returns the way to stop watching.
 */
export function watchColumn(column: HTMLElement): () => void {
  let first = true

  function fit() {
    const before = first ? null : shownItems(column)
    first = false
    place()
    // What comes into sight fades in, where the room already is (specs/sidebar-priority SP-11):
    // never a row that pops in.
    if (!before || typeof HTMLElement.prototype.animate !== 'function') return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    for (const item of shownItems(column)) {
      if (!before.has(item)) {
        item.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 200, easing: EASE_OUT })
      }
    }
  }

  function place() {
    share()
    // The list that fills the rest (`data-fit-wrap`, Suggested) wraps what does not fit whole
    // into a second column, clipped (specs/sidebar-fill SF-02): out of sight is also out of
    // the keyboard and of what is read (SF-06).
    for (const list of column.querySelectorAll('[data-fit-wrap]')) {
      const items = [...list.children] as HTMLElement[]
      for (const item of items) item.hidden = false
      const first = items[0]?.offsetLeft ?? 0
      for (const item of items) item.hidden = item.offsetLeft !== first
    }
  }

  function share() {
    // An open "more" shows its whole list and the column scrolls: the others stay (SP-06).
    if (column.querySelector('[data-more=open]')) return
    // A collapsed section has nothing shown: it keeps its marks and takes no room.
    const lists = [...column.querySelectorAll<HTMLElement>('[data-fit-list]')].filter(
      (list) => list.offsetHeight > 0,
    )
    // Outside a size container (the phone's panel), each list up to its maximum (SP-07).
    const counts = lists.map((list) => Number(list.dataset.fitMax))
    if (getComputedStyle(column).containerType === 'size') {
      // What the lists take now (shown items and "more" rows), plus what is left below them.
      const over = column.scrollHeight - column.clientHeight
      const room = column.querySelector<HTMLElement>('[data-fit-room]')
      let free =
        over > 0 ? -over : room ? room.offsetHeight - px(getComputedStyle(room).minHeight) : 0
      let moreRow = 28
      const sections = lists.map((list, i) => {
        const items = [...list.children] as HTMLElement[]
        const shown = items.filter((item) => item.offsetHeight > 0)
        const row = shown[0]?.offsetHeight ?? 0
        const gap = px(getComputedStyle(list).rowGap)
        const more = list.nextElementSibling as HTMLElement | null
        if (more?.offsetHeight) {
          moreRow = more.offsetHeight + px(getComputedStyle(more).marginTop)
          free += moreRow
        }
        if (shown.length) free += shown.length * row + (shown.length - 1) * gap
        const min = Number(list.dataset.fitMin)
        return { total: items.length, min, max: counts[i]!, row, gap }
      })
      // In order of priority (`data-fit-priority`; without it, the page's order), then back to
      // the page's (specs/sidebar-sections SS-10).
      const priority = (i: number) => Number(lists[i]!.dataset.fitPriority ?? i)
      const order = sections.map((_, i) => i).sort((a, b) => priority(a) - priority(b))
      const fitted = fitCounts(
        order.map((i) => sections[i]!),
        free,
        moreRow,
      )
      order.forEach((i, rank) => (counts[i] = fitted[rank]!))
    }
    // The marked items hide, and their "more" shows (specs/sidebar-priority design § 5).
    lists.forEach((list, i) => {
      for (const [j, item] of [...list.children].entries()) {
        item.toggleAttribute('data-cut', j >= counts[i]!)
      }
      list.setAttribute('data-fitted', '')
    })
  }

  fit()
  // The height changed (zoom, a resized window), or the lists did: joined, a favorite moved
  // up, "more" showed up, a section opened. Marking items changes no child: no loop.
  const resized = new ResizeObserver(fit)
  resized.observe(column)
  const changed = new MutationObserver(fit)
  changed.observe(column, { childList: true, subtree: true })
  // A section folding or unfolding: what it frees goes to the others while its height moves, one
  // frame at a time, not once it stops (specs/sidebar-sections SS-09, SP-11). Only height: hovers
  // animate colors all the time.
  let moving = 0
  let frame = 0
  const step = () => {
    fit()
    frame = moving > 0 ? requestAnimationFrame(step) : 0
  }
  const started = (event: TransitionEvent) => {
    if (event.propertyName !== 'height') return
    moving += 1
    if (!frame) frame = requestAnimationFrame(step)
  }
  const stopped = (event: TransitionEvent) => {
    if (event.propertyName !== 'height') return
    moving = Math.max(0, moving - 1)
    fit()
  }
  column.addEventListener('transitionrun', started)
  column.addEventListener('transitionend', stopped)
  column.addEventListener('transitioncancel', stopped)
  return () => {
    resized.disconnect()
    changed.disconnect()
    cancelAnimationFrame(frame)
    column.removeEventListener('transitionrun', started)
    column.removeEventListener('transitionend', stopped)
    column.removeEventListener('transitioncancel', stopped)
  }
}
