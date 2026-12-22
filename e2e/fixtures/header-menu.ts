import { expect, type Page } from '@playwright/test'

/** The "⋯" of a page's header (specs/header-actions HA-02). */
export function headerMore(page: Page) {
  return page
    .getByRole('main')
    .locator('header')
    .getByRole('button', { name: /^More actions for / })
}

/**
 * Opens the "⋯" and returns its menu: the favorite mark and a moderator's tools. The menu comes on
 * the first open (HA-07).
 */
export async function openHeaderMenu(page: Page) {
  await headerMore(page).click()
  const menu = page.getByRole('menu')
  await expect(menu).toBeVisible()
  return menu
}
