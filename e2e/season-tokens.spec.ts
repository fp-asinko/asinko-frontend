import { expect, test, type Page } from '@playwright/test'
import { expectNoA11yViolations } from './fixtures/axe'

// specs/season-tokens-banner against the production build with API_MOCKS=true (the demo user). The
// waitlist lives in the server's memory: joining stays for the rest of the run.

const banner = (page: Page) =>
  page
    .getByRole('complementary', { name: 'Related' })
    .getByRole('region', { name: 'Post well. Get paid.' })

test.describe('Season Tokens banner', () => {
  test.beforeEach(({ isMobile }) => {
    test.skip(isMobile, 'The right column exists from 1024px (ST-01)')
  })

  test('is on the Home and not on a group (ST-01, ST-02)', async ({ page }) => {
    await page.goto('/en')
    await expect(banner(page)).toBeVisible()
    await expect(banner(page)).toContainText('Coming soon')
    // For now without what explains the tokens nor its button (ST-17).
    await expect(banner(page)).not.toContainText('Creator Program')
    await expect(banner(page).getByRole('button')).toHaveCount(0)
    await page.goto('/en/hub/macro')
    await expect(page.getByRole('region', { name: 'Post well. Get paid.' })).toHaveCount(0)
  })

  // The button is out for now (ST-17): its tests wait for it to come back.
  test.skip('joins the list and stays on it after a reload (ST-09, ST-10)', async ({ page }) => {
    await page.goto('/en')
    await banner(page).getByRole('button', { name: 'Notify me at launch' }).click()
    await expect(banner(page).getByText("You're on the list")).toBeFocused()
    await page.reload()
    await expect(banner(page).getByText("You're on the list")).toBeVisible()
    await expect(banner(page).getByRole('button')).toHaveCount(0)
  })

  test.skip('opens the account modal without a session (ST-08)', async ({
    page,
    context,
    baseURL,
  }) => {
    await context.addCookies([{ name: 'asinko-mock-guest', value: '1', url: baseURL! }])
    await page.goto('/en')
    await banner(page).getByRole('button', { name: 'Notify me at launch' }).click()
    await expect(
      page.getByRole('dialog', { name: 'Join Asinko to get notified at launch' }),
    ).toBeVisible()
  })

  for (const theme of ['light', 'dark'] as const) {
    test(`stays accessible in ${theme} (ST-15)`, async ({ page }) => {
      await page.addInitScript((value) => localStorage.setItem('theme', value), theme)
      await page.goto('/en')
      if (theme === 'dark') await expect(page.locator('html')).toHaveClass(/dark/)
      await expect(banner(page)).toBeVisible()
      await expectNoA11yViolations(page)
    })
  }
})
