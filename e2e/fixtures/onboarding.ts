import { expect, type Page } from '@playwright/test'

/**
 * After choosing a username comes the onboarding (specs/onboarding OB-01), which ends where the
 * sign-up was going: checks it carries that destination, skips it all and waits to be there.
 */
export async function skipOnboarding(page: Page, destination: RegExp) {
  await expect(page).toHaveURL(/\/en\/onboarding\?/)
  const next = new URL(page.url()).searchParams.get('next') ?? ''
  expect(next).toMatch(destination)
  await page.getByRole('button', { name: 'Skip all' }).click()
  await expect(page).toHaveURL(destination)
}
