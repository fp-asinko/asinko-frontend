import { expect, test, type Page } from '@playwright/test'
import { expectNoA11yViolations } from './fixtures/axe'

// specs/sidebar-priority against the production build with API_MOCKS=true. The demo has 3
// groups: to see the sharing, the tests copy rows inside the page, which also proves it shares
// again when a list changes (SP-06). The left column exists from md: desktop only.

const column = (page: Page) => page.locator('#left-column')

const foldModeration = {
  name: 'asinko-sidebar-closed',
  value: 'moderation',
  url: 'http://localhost:3100',
}

/**
 * Items each list has and shows, in order of priority (specs/sidebar-sections SS-10: Moderation,
 * Groups, Recent, People, Assets), whether the column scrolls, and whether any is cut.
 */
async function layout(page: Page) {
  return column(page).evaluate((el) => {
    const box = el.getBoundingClientRect()
    const shown = (list: Element) =>
      [...list.children].filter((item) => (item as HTMLElement).offsetHeight > 0)
    const lists = [...el.querySelectorAll<HTMLElement>('[data-fit-list]')]
      .filter((list) => list.offsetHeight > 0)
      .sort((a, b) => Number(a.dataset.fitPriority) - Number(b.dataset.fitPriority))
    const cut = lists.some((list) =>
      shown(list).some((item) => item.getBoundingClientRect().bottom > box.bottom + 1),
    )
    const count = (list: HTMLElement) => ({
      priority: Number(list.dataset.fitPriority),
      total: list.children.length,
      shown: shown(list).length,
    })
    const all = lists.map(count)
    return {
      groups: all.find((list) => list.priority === 2)!,
      // People and assets: after groups in line.
      lower: all.filter((list) => list.priority > 3),
      scrolls: el.scrollHeight > el.clientHeight + 1,
      cut,
    }
  })
}

/** Copies the first row of Groups until it has `total`. */
async function grow(page: Page, total: number) {
  await column(page).evaluate((el, total) => {
    const list = el.querySelector('[data-fit-list][data-fit-priority="2"]')!
    while (list.children.length < total) list.append(list.children[0]!.cloneNode(true))
  }, total)
}

/** Waits for the deferred watcher (ColumnFit) to mark the lists. */
async function fitted(page: Page) {
  // A hidden list (Recent with nothing yet) is never measured.
  await expect(
    column(page).locator('[data-fit-list]:not([data-fitted])').filter({ visible: true }),
  ).toHaveCount(0)
}

test.describe('The left column shares its height, groups first', () => {
  test.beforeEach(async ({ page, isMobile }) => {
    test.skip(isMobile, 'The left column exists from md')
    // Moderation folded: the groups other tests create are moderated by the demo and kept by the
    // mock server, and Moderation goes first in line (specs/sidebar-sections SS-10). Folded, it
    // takes no room (SS-09), so the sharing below sees the demo's data only.
    await page.context().addCookies([foldModeration])
    await page.setViewportSize({ width: 1280, height: 1000 })
    await page.goto('/en')
    await expect(page.getByRole('region', { name: 'Your interests' })).toBeVisible()
    await fitted(page)
  })

  test('more groups take the room first, up to 10, without scroll or cut rows (SP-03, SP-05)', async ({
    page,
  }) => {
    await grow(page, 14)
    await expect.poll(async () => (await layout(page)).groups.shown).toBeGreaterThan(3)
    const tall = await layout(page)
    expect(tall).toMatchObject({ scrolls: false, cut: false })
    // While groups still leave rows out, the lists below keep their minimum, plus at most one
    // lower row in the gap too short for a group (SP-03).
    const extra = tall.lower.reduce((sum, list) => sum + list.shown - Math.min(list.total, 3), 0)
    expect(extra).toBeLessThanOrEqual(1)
    // With all the room in the world, never more than 10.
    await page.setViewportSize({ width: 1280, height: 1800 })
    await expect.poll(async () => (await layout(page)).groups.shown).toBe(10)
    await expect(column(page).getByRole('button', { name: 'more: Groups' })).toBeVisible()
  })

  test('a lower window takes rows from the end, groups last; the minimums stay (SP-03, SP-06)', async ({
    page,
  }) => {
    await grow(page, 14)
    await expect.poll(async () => (await layout(page)).groups.shown).toBeGreaterThan(3)
    const before = (await layout(page)).groups.shown

    await page.setViewportSize({ width: 1280, height: 800 })
    await expect.poll(async () => (await layout(page)).groups.shown).toBeLessThan(before)
    const low = await layout(page)
    expect(low).toMatchObject({ scrolls: false, cut: false })
    expect(low.groups.shown).toBeGreaterThanOrEqual(3)
  })

  test('an open "more" shows its list whole; closing it shares again (SP-06)', async ({ page }) => {
    await grow(page, 14)
    const more = column(page).getByRole('button', { name: 'more: Groups' })
    await expect(more).toBeVisible()
    const shared = (await layout(page)).groups.shown
    await more.click()
    await expect.poll(async () => (await layout(page)).groups.shown).toBe(14)
    await column(page).getByRole('button', { name: 'less: Groups' }).click()
    await expect.poll(async () => (await layout(page)).groups.shown).toBe(shared)
  })

  test('without Suggested, the lists take its room (SP-01, SP-04)', async ({ page }) => {
    await grow(page, 14)
    await expect.poll(async () => (await layout(page)).groups.shown).toBeGreaterThan(3)
    const withSuggested = (await layout(page)).groups.shown
    // What the server draws without suggestions (design § 1): the room, empty and without its
    // minimum.
    await column(page).evaluate((el) => {
      const room = el.querySelector<HTMLElement>('[data-fit-room]')!
      room.replaceChildren()
      room.style.minHeight = '0px'
    })
    await expect.poll(async () => (await layout(page)).groups.shown).toBeGreaterThan(withSuggested)
    expect(await layout(page)).toMatchObject({ scrolls: false, cut: false })
  })

  test('what is left out is out of the keyboard, and axe passes (SP-09)', async ({ page }) => {
    await grow(page, 14)
    await expect(column(page).getByRole('button', { name: 'more: Groups' })).toBeVisible()
    const reachable = await column(page).evaluate(
      (el) =>
        [...el.querySelectorAll<HTMLElement>('[data-cut] a, [data-cut] button')].filter(
          (control) => control.offsetParent !== null,
        ).length,
    )
    expect(reachable).toBe(0)
    await expectNoA11yViolations(page)
  })
})
