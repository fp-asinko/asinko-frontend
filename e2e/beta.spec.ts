import { expect, test, type Page } from '@playwright/test'
import { expectNoA11yViolations } from './fixtures/axe'
import { WELCOME_SEEN } from './fixtures/welcome'

// specs/beta: "beta" and the version by the logo, the welcome and the Report a bug page. These tests start
// without the welcome's cookie, which every other context has (playwright.config.ts).

const TIME_ZONE = {
  name: 'asinko-tz',
  value: 'UTC',
  domain: 'localhost',
  path: '/',
  expires: -1,
  httpOnly: false,
  secure: false,
  sameSite: 'Lax' as const,
}

test.use({ storageState: { cookies: [TIME_ZONE], origins: [] } })

const welcome = (page: Page) => page.getByRole('dialog', { name: 'Welcome to the Asinko beta' })

test.describe('Beta (specs/beta)', () => {
  test('says beta and the version by the logo, also at 360 px (BT-01, BT-03)', async ({
    page,
    context,
  }) => {
    await context.addCookies([WELCOME_SEEN])
    await page.setViewportSize({ width: 360, height: 780 })
    await page.goto('/en')
    const label = page.getByRole('banner').getByText(/^beta \d+\.\d+\.\d+$/)
    await expect(label).toBeVisible()
    const box = await label.boundingBox()
    expect(box!.x + box!.width).toBeLessThanOrEqual(360)
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360)
  })

  test('welcomes the first visit once, and points to the profile menu (BT-06 to BT-08, BT-10)', async ({
    page,
  }) => {
    await page.goto('/en')
    await expect(welcome(page)).toBeVisible()
    await expect(welcome(page)).toContainText('Open the menu of your profile picture')
    await expect(page.getByRole('button', { name: 'Got it' })).toBeFocused()
    await expectNoA11yViolations(page)

    await page.getByRole('button', { name: 'Got it' }).click()
    await expect(welcome(page)).toBeHidden()
    await page.reload()
    await expect(page.getByRole('article').first()).toBeVisible()
    // Longer than the welcome's wait: it would be open by now.
    await expect(welcome(page)).toBeHidden({ timeout: 2000 })
  })

  test('without a session it points to the "⋯", whose Report a bug opens its page and sends (BT-07, BT-12 to BT-17)', async ({
    page,
    context,
    baseURL,
  }) => {
    await context.addCookies([{ name: 'asinko-mock-guest', value: '1', url: baseURL! }])
    await page.goto('/en/hub/defi')
    await expect(welcome(page)).toContainText('Open the More options menu at the top')
    await page.keyboard.press('Escape')
    await expect(welcome(page)).toBeHidden()

    await page.getByRole('button', { name: 'More options' }).click()
    await page.getByRole('menuitem', { name: 'Report a bug' }).click()
    await expect(page).toHaveURL(/\/en\/report-bug\?from=%2Fen%2Fhub%2Fdefi$/)
    await expect(page.getByRole('heading', { level: 1, name: 'Report a bug' })).toBeVisible()

    // A field left wrong says so and takes the focus; nothing is sent (BT-17).
    const send = page.getByRole('button', { name: 'Send' })
    await send.click()
    const happened = page.getByLabel('What happened?')
    await expect(happened).toBeFocused()
    await expect(page.getByText('Tell us what happened, in 10 to 2,000 characters.')).toBeVisible()

    // Without a session it asks for an email to reply (BT-14). Without Resend's key the e2e server
    // simulates the send (BT-21).
    await happened.fill('The join button does nothing on the defi group')
    await page.getByLabel('Your email (optional)').fill('someone@example.com')
    await send.click()
    await expect(page.getByRole('heading', { name: 'Thanks! We got your report.' })).toBeFocused()
    await expect(page.getByRole('link', { name: 'Back to where you were' })).toHaveAttribute(
      'href',
      '/en/hub/defi',
    )
  })

  test("the page fits 360 px, is accessible, and redirects another locale's word (BT-13, BT-22)", async ({
    page,
    context,
  }) => {
    await context.addCookies([WELCOME_SEEN])
    await page.setViewportSize({ width: 360, height: 780 })
    const response = await page.goto('/en/reportar-bug?from=/en/hub/defi')
    expect(response?.request().redirectedFrom()?.url()).toMatch(/\/en\/reportar-bug/)
    await expect(page).toHaveURL(/\/en\/report-bug\?from=%2Fen%2Fhub%2Fdefi$/)
    await expect(page.getByRole('button', { name: 'Send' })).toBeVisible()
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360)
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /noindex/)
    await expectNoA11yViolations(page)
  })

  test('with a session, Report a bug is in the profile menu and asks no email (BT-12, BT-14)', async ({
    page,
    context,
    isMobile,
  }) => {
    await context.addCookies([WELCOME_SEEN])
    await page.goto('/en')
    await page
      .getByRole('button', { name: 'Profile: your account menu' })
      .filter({ visible: true })
      .first()
      .click()
    const item = isMobile
      ? page
          .getByRole('dialog', { name: 'Profile: your account menu' })
          .getByRole('link', { name: 'Report a bug' })
      : page.getByRole('menuitem', { name: 'Report a bug' })
    await item.click()
    await expect(page).toHaveURL(/\/en\/report-bug\?from=%2Fen$/)
    await expect(page.getByLabel('What happened?')).toBeVisible()
    await expect(page.getByLabel('Your email (optional)')).toHaveCount(0)
  })
})
