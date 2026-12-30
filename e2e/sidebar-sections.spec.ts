import { expect, test, type Page } from '@playwright/test'
import { expectNoA11yViolations } from './fixtures/axe'

// specs/sidebar-sections against the production build with API_MOCKS=true (the demo user, who
// moderates #trading-on-chain). Each test has its own browser context: its own cookies.

const column = (page: Page) => page.locator('#left-column')
const region = (page: Page, name: string) => column(page).getByRole('region', { name })
const links = (page: Page, name: string) =>
  region(page, name)
    .getByRole('link')
    .evaluateAll((all) => all.map((link) => link.getAttribute('href')))

test.describe('The left column, as Reddit’s', () => {
  test.beforeEach(async ({ page, isMobile }) => {
    test.skip(isMobile, 'The left column exists from md; the phone panel has its own test')
    await page.setViewportSize({ width: 1280, height: 1000 })
  })

  test('Recent shows the groups and assets visited, last first, without a reload (SS-01 to SS-03)', async ({
    page,
  }) => {
    // Moderation folded: the groups other tests create are moderated by the demo, and Moderation
    // goes first in line for the height (SS-10). Folded, it leaves Recent its room (SS-09).
    await page
      .context()
      .addCookies([
        { name: 'asinko-sidebar-closed', value: 'moderation', url: 'http://localhost:3100' },
      ])
    await page.goto('/en')
    // Nothing visited yet: no Recent.
    await expect(region(page, 'Groups')).toBeVisible()
    await expect(region(page, 'Recent')).toBeHidden()

    // Navigating inside the site, from the column itself: the layout is not drawn again.
    await region(page, 'Groups').getByRole('list').getByRole('link').first().click()
    await expect(page).toHaveURL(/\/en\/hub\//)
    const group = new URL(page.url()).pathname
    await region(page, 'Assets').getByRole('list').getByRole('link').first().click()
    await expect(page).toHaveURL(/\/en\/asset\//)
    const asset = new URL(page.url()).pathname

    await expect(region(page, 'Recent')).toBeVisible()
    await expect.poll(() => links(page, 'Recent')).toEqual([asset, group])
    // At the end of the column, right before Resources (SS-15).
    await expect(column(page).getByRole('heading').nth(-2)).toHaveText('Recent')

    // Reloaded, the server draws the same (SS-03).
    await page.reload()
    await expect.poll(() => links(page, 'Recent')).toEqual([asset, group])

    // Folded and reloaded, its header stays, so it can open again (SS-08).
    const toggle = () => region(page, 'Recent').getByRole('button', { name: 'Recent', exact: true })
    await toggle().click()
    await page.reload()
    await expect(toggle()).toHaveAttribute('aria-expanded', 'false')
    await toggle().click()
    await expect.poll(() => links(page, 'Recent')).toEqual([asset, group])
  })

  test('a broken cookie is no Recent, and nothing breaks (SS-12)', async ({ page, context }) => {
    await context.addCookies([
      { name: 'asinko-recent', value: '%7Bnot-json', url: 'http://localhost:3100' },
      { name: 'asinko-sidebar-closed', value: '%3Cscript%3E', url: 'http://localhost:3100' },
    ])
    await page.goto('/en')
    await expect(region(page, 'Groups')).toBeVisible()
    await expect(region(page, 'Recent')).toBeHidden()
  })

  test('Moderation lists the groups you moderate, above Groups and not again in it (SS-06)', async ({
    page,
  }) => {
    await page.goto('/en')
    const moderation = region(page, 'Moderation')
    await expect(moderation.getByRole('link', { name: /trading-on-chain MOD/ })).toBeVisible()
    await expect(
      region(page, 'Groups').getByRole('link', { name: /trading-on-chain/ }),
    ).toHaveCount(0)
    const headings = await column(page).getByRole('heading').allTextContents()
    expect(headings.indexOf('Moderation')).toBeLessThan(headings.indexOf('Groups'))
  })

  test('a folded section stays folded after a reload, and gives its height to the others (SS-08, SS-09)', async ({
    page,
  }) => {
    await page.goto('/en')
    const toggle = region(page, 'Assets').getByRole('button', { name: 'Assets', exact: true })
    await toggle.click()
    await expect(toggle).toHaveAttribute('aria-expanded', 'false')

    await page.reload()
    await expect(
      region(page, 'Assets').getByRole('button', { name: 'Assets', exact: true }),
    ).toHaveAttribute('aria-expanded', 'false')
    await expect(
      region(page, 'Groups').getByRole('button', { name: 'Groups', exact: true }),
    ).toHaveAttribute('aria-expanded', 'true')

    await region(page, 'Assets').getByRole('button', { name: 'Assets', exact: true }).click()
    await page.reload()
    await expect(
      region(page, 'Assets').getByRole('button', { name: 'Assets', exact: true }),
    ).toHaveAttribute('aria-expanded', 'true')
  })

  for (const theme of ['light', 'dark'] as const) {
    test(`the column passes axe with its new sections in ${theme} (SS-12)`, async ({ page }) => {
      await page.addInitScript((value) => localStorage.setItem('theme', value), theme)
      await page.goto('/en')
      if (theme === 'dark') await expect(page.locator('html')).toHaveClass(/dark/)
      await region(page, 'Groups').getByRole('list').getByRole('link').first().click()
      await expect(page).toHaveURL(/\/en\/hub\//)
      await expect(region(page, 'Recent')).toBeVisible()
      await expect(region(page, 'Moderation')).toBeVisible()
      await expectNoA11yViolations(page)
    })
  }
})

test('the phone panel remembers a folded section too (SS-08)', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 640 })
  await page.goto('/en')
  await page.getByRole('button', { name: 'Open menu' }).click()
  const people = page.getByRole('dialog').getByRole('region', { name: 'People' })
  await people.getByRole('button', { name: 'People', exact: true }).click()

  await page.reload()
  await page.getByRole('button', { name: 'Open menu' }).click()
  await expect(
    page
      .getByRole('dialog')
      .getByRole('region', { name: 'People' })
      .getByRole('button', { name: 'People', exact: true }),
  ).toHaveAttribute('aria-expanded', 'false')
})
