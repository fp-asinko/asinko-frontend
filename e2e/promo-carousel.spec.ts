import { expect, test, type Page } from '@playwright/test'
import { expectNoA11yViolations } from './fixtures/axe'

// specs/promo-carousel against the production build with API_MOCKS=true. The clock is the
// page's own (page.clock): six seconds pass without waiting them.

const carousel = (page: Page) => page.getByRole('region', { name: 'Announcements' })
/** The slide that shows: the one that is not inert. */
const shown = (page: Page) => carousel(page).locator('[aria-roledescription="slide"]:not([inert])')

test.describe('The right column banners', () => {
  test.skip(({ isMobile }) => isMobile, 'The right column exists from lg')

  test('turn by themselves every 6 seconds, without controls, and nothing jumps (PC-04 to PC-06)', async ({
    page,
  }) => {
    await page.clock.install()
    await page.setViewportSize({ width: 1280, height: 900 })
    await page.goto('/en')
    await expect(shown(page)).toContainText('Post well. Get paid.')
    await expect(carousel(page).getByRole('button')).toHaveCount(0)
    const height = (await carousel(page).boundingBox())!.height

    await page.clock.runFor(6000)
    await expect(shown(page)).toContainText('Call it. Beat them.')
    await page.clock.runFor(6000)
    await expect(shown(page)).toContainText('Talk markets, live.')
    expect((await carousel(page).boundingBox())!.height).toBe(height)
  })

  test('holds while the pointer is over it (PC-07)', async ({ page }) => {
    await page.clock.install()
    await page.setViewportSize({ width: 1280, height: 900 })
    await page.goto('/en')
    await carousel(page).hover()
    await page.clock.runFor(13000)
    await expect(shown(page)).toContainText('Post well. Get paid.')
  })

  test('never moves with reduced motion (PC-08)', async ({ page }) => {
    await page.clock.install()
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.setViewportSize({ width: 1280, height: 900 })
    await page.goto('/en')
    await page.clock.runFor(13000)
    await expect(shown(page)).toContainText('Post well. Get paid.')
  })

  test('the server draws Tokens (PC-10)', async ({ request }) => {
    const html = await (await request.get('/en')).text()
    expect(html).toContain('aria-roledescription="carousel"')
    expect(html).toContain('Post well. Get paid.')
  })

  for (const theme of ['light', 'dark'] as const) {
    test(`passes axe in ${theme} (PC-09)`, async ({ page }) => {
      await page.addInitScript((value) => localStorage.setItem('theme', value), theme)
      await page.setViewportSize({ width: 1280, height: 900 })
      await page.goto('/en')
      if (theme === 'dark') await expect(page.locator('html')).toHaveClass(/dark/)
      await expect(shown(page)).toBeVisible()
      await expectNoA11yViolations(page)
    })
  }
})
