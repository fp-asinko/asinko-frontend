import { expect, type Page } from '@playwright/test'

/**
 * The welcome page (/welcome) goes on to the onboarding's page (specs/onboarding OB-01), which
 * ends where the sign-up was going: checks it carries that destination, skips it all and waits to
 * be there.
 */
export async function skipOnboarding(page: Page, destination: RegExp) {
  await expect(page).toHaveURL(/\/en\/onboarding\?/)
  const next = new URL(page.url()).searchParams.get('next') ?? ''
  expect(next).toMatch(destination)
  await page.getByRole('button', { name: 'Skip all' }).click()
  await expect(page).toHaveURL(destination)
}

/**
 * The account modal goes on to the onboarding in the same modal (OB-01 rev. 2): closing it skips
 * it all (D-09) and lands where the sign-up was going.
 */
export async function skipOnboardingInModal(page: Page, destination: RegExp) {
  const dialog = page.getByRole('dialog', { name: 'What are you into?' })
  await expect(dialog).toBeVisible()
  await dialog.getByRole('button', { name: 'Close' }).click()
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await expect(page).toHaveURL(destination)
}
