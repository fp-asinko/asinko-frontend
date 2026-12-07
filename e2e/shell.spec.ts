import { expect, test } from '@playwright/test'
import { collectConsoleErrors, expectNoA11yViolations } from './fixtures/axe'

// F-23, F-23b, F-26 and general health of the shell.
test.describe('app shell', () => {
  test('has no console errors (CSP violations, hydration mismatches)', async ({ page }) => {
    const errors = collectConsoleErrors(page)
    await page.goto('/es')
    await page.waitForLoadState('networkidle')
    expect(errors).toEqual([])
  })

  test('passes the automated accessibility check', async ({ page }) => {
    await page.goto('/es')
    await expectNoA11yViolations(page)
  })

  test('starts with a skip link that moves focus to the content', async ({ page }) => {
    await page.goto('/en')
    await page.keyboard.press('Tab')
    const skip = page.getByRole('link', { name: 'Skip to content' })
    await expect(skip).toBeFocused()
    await page.keyboard.press('Enter')
    await expect(page.getByRole('main')).toBeFocused()
  })

  // T-04 rebuilt the shell after the prototype: the bottom bar (mobile) is the main navigation,
  // and the destinations that do not exist yet are coming soon (H-26).
  test('only links destinations that exist (F-23b, H-26)', async ({ page, isMobile }) => {
    await page.goto('/en')
    if (isMobile) {
      const nav = page.getByRole('navigation', { name: 'Main navigation' })
      await expect(nav.getByRole('link')).toHaveText(['Home', 'Create'])
      // Notif opens the notifications' panel (specs/notifications-center).
      await expect(nav.getByRole('button', { name: /^Notifications/ })).toBeVisible()
      // Profile opens your account's menu, a panel from the right (specs/profile-menu PM-06).
      await expect(nav.getByRole('button', { name: 'Profile: your account menu' })).toHaveAttribute(
        'aria-haspopup',
        'dialog',
      )
      // Search opens its full screen (specs/search SR-05).
      await expect(nav.getByRole('button', { name: 'Search' })).toHaveAttribute(
        'aria-haspopup',
        'dialog',
      )
      // Create goes to the page to create a post (specs/submit-page SU-02).
      await expect(nav.getByRole('link', { name: 'Create' })).toHaveAttribute('href', '/en/submit')
    } else {
      await expect(page.getByRole('navigation', { name: 'Main navigation' })).toBeHidden()
      await expect(page.getByRole('banner').getByRole('link').first()).toHaveAttribute(
        'href',
        '/en',
      )
    }
  })
})

test.describe('layout by width (F-23, F-26)', () => {
  for (const width of [360, 800, 1280, 1440]) {
    test(`${width}px has no horizontal scroll`, async ({ page }) => {
      await page.setViewportSize({ width, height: 800 })
      await page.goto('/es')
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      )
      expect(overflow).toBe(0)
    })
  }

  test('mobile: bottom bar and menu panel, no fixed left column', async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 800 })
    await page.goto('/en')
    await expect(page.getByRole('button', { name: 'Open menu' })).toBeVisible()
    await expect(page.getByRole('region', { name: 'Your interests' })).toBeHidden()

    await page.getByRole('button', { name: 'Open menu' }).click()
    const panel = page.getByRole('dialog', { name: 'Menu' })
    await expect(panel.getByRole('region', { name: 'Your interests' })).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(panel).toBeHidden()
    await expect(page.getByRole('button', { name: 'Open menu' })).toBeFocused()
  })

  test('mobile: the menu panel scrolls to its end, with no visible title (PO, 2026-10-26)', async ({
    page,
    context,
    baseURL,
  }) => {
    // A guest: the "New to Asinko?" card on top pushes the communities past the screen.
    await context.addCookies([{ name: 'asinko-mock-guest', value: '1', url: baseURL! }])
    await page.setViewportSize({ width: 360, height: 640 })
    await page.goto('/en')
    await page.getByRole('button', { name: 'Open menu' }).click()
    const panel = page.getByRole('dialog', { name: 'Menu' })
    await expect(panel).toBeVisible()
    await expect(panel.getByText('Menu', { exact: true })).toHaveClass(/sr-only/)

    const last = panel.getByRole('link').last()
    await last.scrollIntoViewIfNeeded()
    await expect(last).toBeInViewport()
    // Scrolled inside the panel: the page behind stays where it was.
    expect(await page.evaluate(() => window.scrollY)).toBe(0)
  })

  test('desktop: fixed left column, no menu button or bottom bar', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 })
    await page.goto('/en')
    await expect(page.getByRole('region', { name: 'Your interests' })).toBeVisible()
    await expect(page.getByRole('button', { name: 'Open menu' })).toBeHidden()
  })
})

// The columns are as tall as the window under the header, 60px plus its 1px border: a page shorter
// than the window never scrolls (it scrolled 1px, PO 2026-11-02).
test('a short page does not scroll on a tall window', async ({ page, isMobile }) => {
  test.skip(isMobile, 'The side columns are desktop only')
  await page.setViewportSize({ width: 1484, height: 1313 })
  await page.goto('/en/submit?type=thesis')
  await expect(page.getByRole('main').getByRole('textbox', { name: 'Claim' })).toBeVisible()
  const overflow = await page.evaluate(
    () => document.documentElement.scrollHeight - document.documentElement.clientHeight,
  )
  expect(overflow).toBe(0)
})
