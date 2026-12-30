import { expect, test, type Page } from '@playwright/test'
import { expectNoA11yViolations } from './fixtures/axe'
import { asGuest } from './fixtures/settings'

// specs/sidebar-resources against the production build with API_MOCKS=true. Each test has its own
// browser context: its own cookies, so Resources starts folded.

const column = (page: Page) => page.locator('#left-column')
const resources = (scope: ReturnType<Page['locator']>) =>
  scope.getByRole('region', { name: 'Resources' })
const toggle = (scope: ReturnType<Page['locator']>) =>
  resources(scope).getByRole('button', { name: 'Resources', exact: true })

/** Waits for the deferred watcher (ColumnFit) to mark the lists. */
async function fitted(page: Page) {
  await expect(
    column(page).locator('[data-fit-list]:not([data-fitted])').filter({ visible: true }),
  ).toHaveCount(0)
}

/** Shown items of Groups, and whether any shown item of the column ends below it. */
async function groupsAndCut(page: Page) {
  return column(page).evaluate((el) => {
    const box = el.getBoundingClientRect()
    const shown = [...el.querySelectorAll<HTMLElement>('[data-fit-list] > li')].filter(
      (item) => item.offsetHeight > 0,
    )
    const groups = el.querySelector('[data-fit-list][data-fit-priority="2"]')!
    return {
      groups: [...groups.children].filter((item) => (item as HTMLElement).offsetHeight > 0).length,
      cut: shown.some((item) => item.getBoundingClientRect().bottom > box.bottom + 1),
      scrolls: el.scrollHeight > el.clientHeight + 1,
    }
  })
}

test.describe('Resources, at the end of the left column', () => {
  test.beforeEach(async ({ page, isMobile }) => {
    test.skip(isMobile, 'The left column exists from md; the phone panel has its own test')
    await page.setViewportSize({ width: 1280, height: 900 })
  })

  test('arrives folded, opens with the company and the quiz, and stays open (RS-01 to RS-03, RS-12)', async ({
    page,
  }) => {
    await page.goto('/en')
    const scope = column(page)
    await expect(
      scope.getByRole('region', { name: 'Your interests' }).getByRole('heading').last(),
    ).toHaveText('Resources')
    await expect(toggle(scope)).toHaveAttribute('aria-expanded', 'false')
    await expect(resources(scope).getByRole('button', { name: 'About' })).toBeHidden()

    await toggle(scope).click()
    await expect(resources(scope).getByRole('button', { name: 'About' })).toBeVisible()
    await expect(resources(scope).getByRole('link', { name: 'Investor quiz' })).toBeVisible()
    // The legal links, copyright and version are the right column's footer (RS-13).
    await expect(resources(scope).getByText(/Privacy/)).toHaveCount(0)
    await expect(resources(scope).getByText(/^Version /)).toHaveCount(0)

    await page.reload()
    await expect(toggle(column(page))).toHaveAttribute('aria-expanded', 'true')
  })

  test('a link says "Coming soon", inside the column (RS-02, RS-07)', async ({ page }) => {
    await page.goto('/en')
    await toggle(column(page)).click()
    // Force skips waiting for the element to stand still: wait for the panel to finish opening,
    // or the click lands on its header while it moves up.
    await page.waitForFunction(() =>
      document.getAnimations().every((each) => each.effect?.getTiming().iterations === Infinity),
    )
    // Coming soon controls are aria-disabled: Playwright needs force (testing.md).
    const about = resources(column(page)).getByRole('button', { name: 'About' })
    await expect(about).toHaveAttribute('aria-disabled', 'true')
    await about.click({ force: true })
    const bubble = column(page).getByRole('status').filter({ hasText: 'Coming soon' }).first()
    await expect(bubble).toBeVisible()
    const [inner, outer] = [await bubble.boundingBox(), await column(page).boundingBox()]
    expect(inner!.x).toBeGreaterThanOrEqual(outer!.x)
    expect(inner!.x + inner!.width).toBeLessThanOrEqual(outer!.x + outer!.width)
  })

  test('takes you to the investor quiz, marked there as the current page (RS-10)', async ({
    page,
  }) => {
    await page.goto('/en')
    await toggle(column(page)).click()
    const quiz = resources(column(page)).getByRole('link', { name: 'Investor quiz' })
    await quiz.click()
    await expect(page).toHaveURL(/\/en\/quiz$/)
    // The column lives in the layout: it stays open, and the link knows it is the page.
    await expect(quiz).toHaveAttribute('aria-current', 'page')
  })

  test('opened, the lists give it rows, and none is cut (RS-04)', async ({ page }) => {
    // Moderation folded: the groups other tests create stay in the mock server (sidebar-sections).
    await page
      .context()
      .addCookies([
        { name: 'asinko-sidebar-closed', value: 'moderation', url: 'http://localhost:3100' },
      ])
    await page.setViewportSize({ width: 1280, height: 1000 })
    await page.goto('/en')
    await fitted(page)
    // More groups than fit, as in e2e/sidebar-priority.spec.ts.
    await column(page).evaluate((el) => {
      const list = el.querySelector('[data-fit-list][data-fit-priority="2"]')!
      while (list.children.length < 14) list.append(list.children[0]!.cloneNode(true))
    })
    await expect.poll(async () => (await groupsAndCut(page)).groups).toBeGreaterThan(3)
    const before = await groupsAndCut(page)

    await toggle(column(page)).click()
    await expect(resources(column(page)).getByRole('link', { name: 'Investor quiz' })).toBeVisible()
    await expect.poll(async () => (await groupsAndCut(page)).groups).toBeLessThan(before.groups)
    expect(await groupsAndCut(page)).toMatchObject({ cut: false, scrolls: false })
  })

  test('is in the column on a tablet, where the version does not show (RS-05, RS-15)', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 800, height: 900 })
    await page.goto('/en')
    await expect(page.getByRole('complementary', { name: 'Related' })).toBeHidden()
    await toggle(column(page)).click()
    await expect(resources(column(page)).getByRole('button', { name: 'About' })).toBeVisible()
    await expect(page.getByText(/^Version /)).toBeHidden()
  })

  test('is there without a session too (RS-01)', async ({ page, context, baseURL }) => {
    await asGuest(context, baseURL)
    await page.goto('/en')
    await expect(page.getByRole('heading', { name: 'New to Asinko?' })).toBeVisible()
    await toggle(column(page)).click()
    await expect(resources(column(page)).getByRole('button', { name: 'About' })).toBeVisible()
  })

  for (const theme of ['light', 'dark'] as const) {
    test(`passes axe opened in ${theme} (RS-07)`, async ({ page }) => {
      await page.addInitScript((value) => localStorage.setItem('theme', value), theme)
      await page.goto('/en')
      if (theme === 'dark') await expect(page.locator('html')).toHaveClass(/dark/)
      await toggle(column(page)).click()
      await expect(
        resources(column(page)).getByRole('link', { name: 'Investor quiz' }),
      ).toBeVisible()
      await expectNoA11yViolations(page)
    })
  }
})

test('the phone panel ends with Resources, folded and remembered (RS-05)', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 640 })
  await page.goto('/en')
  await page.getByRole('button', { name: 'Open menu' }).click()
  const panel = page.getByRole('dialog')
  await expect(toggle(panel)).toHaveAttribute('aria-expanded', 'false')
  await toggle(panel).click()
  await expect(resources(panel).getByRole('button', { name: 'About' })).toBeVisible()

  await page.reload()
  await page.getByRole('button', { name: 'Open menu' }).click()
  await expect(toggle(page.getByRole('dialog'))).toHaveAttribute('aria-expanded', 'true')
})

test.describe('The right column footer (RS-13, RS-14)', () => {
  test.beforeEach(async ({ isMobile }) => {
    test.skip(isMobile, 'The right column exists from lg')
  })

  test('ends the column with the legal links in wrapping rows, copyright and version', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 900 })
    await page.goto('/en')
    const aside = page.getByRole('complementary', { name: 'Related' })
    // Inside the aside a <footer> is no landmark: found by its text, its list the column's last.
    await expect(aside.getByText(/^Version /)).toBeVisible()
    await expect(aside.getByText(/All rights reserved/)).toBeVisible()
    const footer = aside.getByRole('list').last()
    // Six links in a few rows, not one per row (Reddit's format).
    const tops = await footer
      .getByRole('listitem')
      .evaluateAll((items) => items.map((item) => Math.round(item.getBoundingClientRect().top)))
    expect(tops).toHaveLength(6)
    expect(new Set(tops).size).toBeLessThan(6)
    // At the bottom of the column, under the cards (as before RS-06).
    const [column, version] = [
      await aside.boundingBox(),
      await aside.getByText(/^Version /).boundingBox(),
    ]
    expect(version!.y + version!.height).toBeGreaterThan(column!.y + column!.height - 40)
  })

  test('a link says "Coming soon" inside the column (RS-14)', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 900 })
    await page.goto('/en')
    const aside = page.getByRole('complementary', { name: 'Related' })
    const accessibility = aside.getByRole('button', { name: 'Accessibility' })
    await expect(accessibility).toHaveAttribute('aria-disabled', 'true')
    await accessibility.click({ force: true })
    const bubble = aside.getByRole('status').filter({ hasText: 'Coming soon' }).first()
    await expect(bubble).toBeVisible()
    const [inner, outer] = [await bubble.boundingBox(), await aside.boundingBox()]
    expect(inner!.x).toBeGreaterThanOrEqual(outer!.x)
    expect(inner!.x + inner!.width).toBeLessThanOrEqual(outer!.x + outer!.width)
  })
})
