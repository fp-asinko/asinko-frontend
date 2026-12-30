import { expect, test } from '@playwright/test'

// specs/right-column against the production build with API_MOCKS=true.

test.describe('Right column', () => {
  test('is there from lg and stays in view while the feed scrolls (RC-01)', async ({
    page,
    isMobile,
  }) => {
    test.skip(isMobile, 'The column only exists from 1024px (RC-05 has its own test)')
    await page.setViewportSize({ width: 1280, height: 900 })
    await page.goto('/en')
    const column = page.getByRole('complementary', { name: 'Related' })
    await expect(column).toBeVisible()
    await expect(column.getByRole('heading', { name: 'Post well. Get paid.' })).toBeVisible()

    // The feed streams in after the column: a wheel before it arrives scrolls a short page and
    // stops at the top (CI, 2026-10-22). Wait for the cards, and wheel again until it is down.
    await expect(page.getByRole('main').getByRole('article').first()).toBeVisible()
    await expect(async () => {
      await page.mouse.wheel(0, 2500)
      expect(await page.evaluate(() => window.scrollY)).toBeGreaterThan(1000)
    }).toPass()
    const box = await column.boundingBox()
    expect(box?.y).toBeLessThanOrEqual(61)
    await expect(column.getByRole('heading', { name: 'Post well. Get paid.' })).toBeInViewport()
    // The site's footer at its end, back from the left column (specs/sidebar-resources RS-13).
    // Inside the aside a <footer> is no landmark: found by its text.
    await expect(column.getByText(/^Version /)).toBeVisible()
    await expect(column.getByText(/All rights reserved/)).toBeVisible()
  })

  for (const width of [360, 768, 1023]) {
    test(`is not shown below 1024px: ${width}px (RC-05)`, async ({ page }) => {
      await page.setViewportSize({ width, height: 800 })
      await page.goto('/en')
      await expect(page.getByRole('heading', { name: 'Post well. Get paid.' })).toBeHidden()
    })
  }
})
