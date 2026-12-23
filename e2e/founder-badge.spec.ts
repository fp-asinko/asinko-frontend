import { expect, test } from '@playwright/test'
import { expectNoA11yViolations } from './fixtures/axe'

// specs/founder-badge against the production build with API_MOCKS=true: María is a founder.

const SENTENCE = 'This member was part of the founding cohort'

test.describe('Founder dot', () => {
  test("shows on a founder's profile, next to the name, and not on anyone else's (FB-03, FB-04)", async ({
    page,
  }) => {
    await page.goto('/en/user/maria')
    await expect(page.getByRole('heading', { level: 1, name: 'María Ruiz' })).toBeVisible()
    await expect(page.getByRole('button', { name: SENTENCE })).toBeVisible()
    await page.goto('/en/user/federico')
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
    await expect(page.getByRole('button', { name: SENTENCE })).toHaveCount(0)
  })

  test('a tap opens the bubble and the next one closes it, inside the screen (FB-07, FB-10)', async ({
    page,
  }) => {
    await page.goto('/en/user/maria')
    const dot = page.getByRole('button', { name: SENTENCE })
    const bubble = page.getByText(SENTENCE)
    await expect(bubble).toHaveCSS('opacity', '0')
    await dot.click()
    await expect(bubble).toHaveCSS('opacity', '1')
    await expect(bubble).toHaveCSS('font-style', 'italic')
    const box = (await bubble.boundingBox())!
    expect(box.x).toBeGreaterThanOrEqual(0)
    expect(box.x + box.width).toBeLessThanOrEqual(page.viewportSize()!.width)
    await dot.click()
    // With a mouse, hovering keeps it open (FB-06): it leaves first.
    await page.mouse.move(0, 0)
    await expect(bubble).toHaveCSS('opacity', '0')
  })

  test('its touch area is at least 24px around the small dot (FB-09)', async ({ page }) => {
    await page.goto('/en/user/maria')
    const area = await page.getByRole('button', { name: SENTENCE }).evaluate((dot) => {
      const after = getComputedStyle(dot, '::after')
      return { width: parseFloat(after.width), height: parseFloat(after.height) }
    })
    expect(area.width).toBeGreaterThanOrEqual(24)
    expect(area.height).toBeGreaterThanOrEqual(24)
  })

  for (const theme of ['light', 'dark'] as const) {
    test(`stays accessible in ${theme} (FB-14)`, async ({ page }) => {
      await page.addInitScript((value) => localStorage.setItem('theme', value), theme)
      await page.goto('/en/user/maria')
      if (theme === 'dark') await expect(page.locator('html')).toHaveClass(/dark/)
      await expect(page.getByRole('button', { name: SENTENCE })).toBeVisible()
      await expectNoA11yViolations(page)
    })
  }
})
