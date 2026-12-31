import { expect, test, type Page } from '@playwright/test'
import { expectNoA11yViolations } from './fixtures/axe'
import { WELCOME_SEEN } from './fixtures/welcome'

// specs/beta: "beta" and the version by the logo, the welcome and Report a bug. These tests start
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

function mail(href: string | null) {
  const url = new URL(href ?? '')
  return {
    to: url.pathname,
    subject: url.searchParams.get('subject'),
    body: url.searchParams.get('body') ?? '',
  }
}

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

  test('without a session it points to the "⋯", whose Report a bug writes to the team (BT-07, BT-12)', async ({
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
    const item = page.getByRole('menuitem', { name: 'Report a bug' })
    const report = mail(await item.getAttribute('href'))
    expect(report.to).toBe('dev@asinko.com')
    expect(report.subject).toMatch(/^Bug report — Asinko beta \d+\.\d+\.\d+$/)
    expect(report.body).toContain('Page: /en/hub/defi\nVersion: ')
    expect(report.body).toContain('Language: en')
  })

  test('with a session, Report a bug is in the profile menu (BT-12)', async ({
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
    expect(mail(await item.getAttribute('href')).to).toBe('dev@asinko.com')
  })
})
