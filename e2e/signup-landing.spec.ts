import { expect, test, type Page } from '@playwright/test'
import { skipOnboarding } from './fixtures/onboarding'

// specs/signup-landing against the production build with API_MOCKS=true and the guest cookie: a
// sign-up started by an action comes back to the page (SL-03, SL-05). The ones with nothing
// pending, which land on the new profile (SL-01), are in e2e/auth.spec.ts.

test.beforeEach(async ({ context, baseURL }) => {
  await context.addCookies([{ name: 'asinko-mock-guest', value: '1', url: baseURL! }])
})

/** A username no other test (nor another run) has. */
function freshUsername(prefix: string) {
  return `${prefix}_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`
}

/** A guest votes on the first card of a group: the account modal opens for that vote. */
async function voteAsGuest(page: Page) {
  await page.goto('/en/hub/defi')
  await page.getByRole('main').getByRole('button', { name: 'Upvote' }).first().click()
  const invite = page.getByRole('dialog', { name: 'Vote to make your take count' })
  await expect(invite).toBeVisible()
  return invite
}

async function chooseUsername(page: Page, username: string) {
  const second = page.getByRole('dialog', { name: 'Choose your username' })
  await second.getByLabel('Username').fill(username)
  await second.getByRole('checkbox', { name: /I’m 18 or older/ }).click()
  await second.getByRole('button', { name: 'Continue', exact: true }).click()
  await expect(page.getByRole('dialog')).toHaveCount(0)
}

test.describe('Where signing up ends (specs/signup-landing)', () => {
  test('a sign-up started by a vote comes back to its page (SL-03)', async ({ page }) => {
    const invite = await voteAsGuest(page)
    await invite.getByRole('button', { name: 'Create account' }).click()
    const username = freshUsername('vote')
    await page.getByLabel('Email').fill(`${username}@asinko.dev`)
    await page.getByLabel('Password', { exact: true }).fill('long-enough')
    await page.getByRole('dialog').getByRole('button', { name: 'Create account' }).click()

    await chooseUsername(page, username)
    // Through the onboarding first (specs/onboarding OB-01), which ends on the page.
    await skipOnboarding(page, /\/en\/hub\/defi$/)
  })

  test('Google started by a vote comes back to its page too (SL-05)', async ({ page }) => {
    // The simulated Google comes back as the demo user: this one is a new account.
    await page.route(/\/auth\/google\?/, async (route) => {
      const response = await route.fetch({ maxRedirects: 0 })
      const headers = response.headers()
      headers.location = (headers.location ?? '').replace('mock-google-demo', 'mock-google-new')
      await route.fulfill({ response, headers })
    })
    const invite = await voteAsGuest(page)
    await invite.getByRole('link', { name: 'Continue with Google' }).click()

    await chooseUsername(page, freshUsername('gvote'))
    await skipOnboarding(page, /\/en\/hub\/defi$/)
  })
})
