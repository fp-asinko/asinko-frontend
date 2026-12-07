import type { BrowserContext, Locator, Page } from '@playwright/test'

/**
 * Without a session, language and dark mode live in the top bar's "⋯" menu at every size
 * (specs/header-refresh HR-03). Opens it and returns the menu. With the mocks' demo session there
 * is no "⋯" (specs/profile-menu PM-05): use `asGuest` first, or `accountMenu`.
 */
export async function settings(page: Page, moreOptions = 'More options'): Promise<Locator> {
  await page.getByRole('button', { name: moreOptions }).click()
  const menu = page.getByRole('menu')
  await menu.waitFor()
  return menu
}

/** The mocks' guest cookie: no demo session in this browser (specs/guest-experience). */
export async function asGuest(context: BrowserContext, baseURL: string | undefined) {
  await context.addCookies([{ name: 'asinko-mock-guest', value: '1', url: baseURL! }])
}

/**
 * Opens your account's menu (specs/profile-menu): the top bar's dropdown from md, the bottom bar's
 * panel on a phone. Returns it.
 */
export async function accountMenu(
  page: Page,
  name = 'Profile: your account menu',
): Promise<Locator> {
  await page.getByRole('button', { name }).filter({ visible: true }).first().click()
  const menu = page.getByRole('menu').or(page.getByRole('dialog', { name }))
  await menu.waitFor()
  return menu
}
