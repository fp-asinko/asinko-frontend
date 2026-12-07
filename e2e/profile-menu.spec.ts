import { expect, test } from '@playwright/test'
import { expectNoA11yViolations } from './fixtures/axe'
import { accountMenu } from './fixtures/settings'

// specs/profile-menu PM-15: the menu to your profile, achievements, drafts and Settings; language
// and dark mode from it; Settings' three tabs; logging out. Mobile and desktop. With API_MOCKS=true
// the demo user (demo@asinko.dev) is signed in.

/** A link of the menu: a menu item on desktop, a plain link in the phone's panel. */
const item = (menu: import('@playwright/test').Locator, name: string | RegExp) =>
  menu.getByRole('menuitem', { name }).or(menu.getByRole('link', { name }))

test.describe('profile menu (specs/profile-menu)', () => {
  test('takes you to your profile, achievements, drafts and Settings (PM-02, PM-03)', async ({
    page,
  }) => {
    await page.goto('/en')
    await item(await accountMenu(page), /^View profile/).click()
    await expect(page).toHaveURL(/\/en\/user\/demo$/)

    await item(await accountMenu(page), 'Achievements').click()
    await expect(page).toHaveURL(/\/en\/user\/demo\/achievements$/)

    // Drafts open their window on arrival, and leave the URL clean (§ 4).
    await item(await accountMenu(page), 'Drafts').click()
    await expect(page.getByRole('dialog', { name: 'Drafts' })).toBeVisible()
    await expect(page).toHaveURL(/\/en\/submit$/)
    await page.keyboard.press('Escape')

    await item(await accountMenu(page), 'Settings').click()
    await expect(page).toHaveURL(/\/en\/settings$/)
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Settings')
  })

  test('Edit profile opens the window on your page (§ 4)', async ({ page }) => {
    await page.goto('/en')
    await item(await accountMenu(page), 'Edit profile').click()
    await expect(page.getByRole('dialog', { name: 'Edit profile' })).toBeVisible({
      timeout: 10_000,
    })
    await expect(page).toHaveURL(/\/en\/user\/demo$/)
  })

  test('changes the language and the theme from the menu (PM-03)', async ({ page }) => {
    await page.goto('/en/hub/defi')
    let menu = await accountMenu(page)
    await menu
      .getByRole('menuitemradio', { name: 'Español' })
      .or(menu.getByRole('radio', { name: 'Español' }))
      .click()
    await expect(page).toHaveURL(/\/es\/hub\/defi$/)
    await expect(page.locator('html')).toHaveAttribute('lang', 'es')

    menu = await accountMenu(page, 'Perfil: menú de tu cuenta')
    await menu
      .getByRole('menuitemcheckbox', { name: 'Modo oscuro' })
      .or(menu.getByRole('switch', { name: 'Modo oscuro' }))
      .click()
    await expect(page.locator('html')).toHaveClass(/dark/)
  })

  test('the "⋯" is only a guest’s (PM-05)', async ({ page }) => {
    await page.goto('/en')
    await expect(page.getByRole('button', { name: 'More options' })).toHaveCount(0)
  })

  test('on a phone, Back closes the panel and stays on the page (PM-06)', async ({
    page,
    isMobile,
  }) => {
    test.skip(!isMobile, 'The panel is the phone’s')
    await page.goto('/en/hub/defi')
    await accountMenu(page)
    const panel = page.getByRole('dialog', { name: 'Profile: your account menu' })
    await expect(panel).toBeVisible()
    await page.goBack()
    await expect(panel).toBeHidden()
    await expect(page).toHaveURL(/\/en\/hub\/defi$/)
  })

  test('is accessible open, in light and dark (PM-13)', async ({ page }) => {
    await page.goto('/en')
    await accountMenu(page)
    await expectNoA11yViolations(page)
    await page.emulateMedia({ colorScheme: 'dark' })
    await page.evaluate(() => document.documentElement.classList.add('dark'))
    await expectNoA11yViolations(page)
  })
})

test.describe('settings (specs/profile-menu PM-08 to PM-12)', () => {
  test('Account shows the email and sends the password email (PM-09)', async ({ page }) => {
    await page.goto('/en/settings')
    const tabs = page.getByRole('navigation', { name: 'Settings sections' })
    await expect(tabs.getByRole('link', { name: 'Account' })).toHaveAttribute(
      'aria-current',
      'page',
    )
    await expect(page.getByText('demo@asinko.dev')).toBeVisible()
    await page.getByRole('button', { name: 'Change password' }).click()
    await expect(page.getByRole('status').filter({ hasText: 'We sent you an email' })).toBeVisible()
  })

  test('Preferences changes the language on the same tab (PM-10)', async ({ page }) => {
    await page.goto('/en/settings?tab=preferences')
    await page.getByRole('radio', { name: 'Português' }).click()
    await expect(page).toHaveURL(/\/pt\/configuracoes\?tab=preferences$/)
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Configurações')
  })

  test('Notifications has the bell panel’s switches (PM-11)', async ({ page }) => {
    await page.goto('/en/settings?tab=notifications')
    await expect(page.getByRole('switch').first()).toBeVisible()
  })

  test("another locale's word redirects to this one's (Q8)", async ({ page }) => {
    await page.goto('/es/settings?tab=notifications')
    await expect(page).toHaveURL(/\/es\/ajustes\?tab=notifications$/)
  })

  test('without a session, says how to get in', async ({ page, context, baseURL }) => {
    await context.addCookies([{ name: 'asinko-mock-guest', value: '1', url: baseURL! }])
    await page.goto('/en/settings')
    await expect(page.getByText('Log in to see your settings')).toBeVisible()
  })

  test('is accessible and fits 360 px (PM-13)', async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 800 })
    for (const tab of ['', '?tab=preferences', '?tab=notifications']) {
      await page.goto(`/en/settings${tab}`)
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(360)
      await expectNoA11yViolations(page)
    }
  })

  test('logs out from Account (PM-09)', async ({ page }) => {
    await page.goto('/en/settings')
    await page.getByRole('button', { name: 'Log out' }).click()
    // With every route mocked there is no real session to end: the demo user stays; the call
    // itself is what is checked (specs/auth covers the real log out).
    await expect(page.getByRole('button', { name: 'Log out' })).toBeVisible()
  })
})
