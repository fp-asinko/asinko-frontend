import { expect, test, type Page } from '@playwright/test'
import { expectNoA11yViolations } from './fixtures/axe'
import { SERVER_NAVIGATION_MS } from './fixtures/theses'

// specs/launch-0104 § 3 against the production build with API_MOCKS=true. In the simulated Supabase
// (src/mocks/auth.ts), an email that starts with `confirm-` must be confirmed: signing up answers
// without a session, and logging in says so. Its link's token is `mock-confirm:<email>`, spent
// once; `mock-confirm-expired` is always expired (design.md § 3.4).

test.beforeEach(async ({ context, baseURL }) => {
  await context.addCookies([{ name: 'asinko-mock-guest', value: '1', url: baseURL! }])
})

/** An email no other test (nor another run) uses, that must be confirmed. */
function freshEmail() {
  return `confirm-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}@asinko.dev`
}

/** What the email's link opens, coming back to `next`. */
function emailLink(token: string, next: string, landing = 'page') {
  const query = new URLSearchParams({ next, landing, token_hash: token, type: 'signup' })
  return `/auth/confirm?${query.toString()}`
}

async function signUpFromTheModal(page: Page, email: string) {
  // Log in is in the top bar at every size; the modal switches to signing up.
  await page.getByRole('banner').getByRole('button', { name: 'Log in' }).click()
  await page
    .getByRole('dialog', { name: 'Log in to Asinko' })
    .getByRole('button', { name: 'Create an account' })
    .click()
  const dialog = page.getByRole('dialog', { name: 'Join Asinko' })
  await dialog.getByLabel('Email').fill(email)
  await dialog.getByLabel('Password', { exact: true }).fill('long-enough')
  await dialog.getByRole('button', { name: 'Create account' }).click()
}

test.describe('Confirm the email of a new account (specs/launch-0104)', () => {
  test('signs up, waits for the email, and the link goes on to the welcome step (LA-40 to LA-42)', async ({
    page,
  }) => {
    const email = freshEmail()
    await page.goto('/en/hub/defi')
    await signUpFromTheModal(page, email)

    const check = page.getByRole('dialog', { name: 'Check your email' })
    await expect(check.getByRole('status')).toContainText(`We sent a link to ${email}`)
    const again = check.getByRole('button', { name: 'Send it again' })
    await expect(again).toHaveAttribute('aria-disabled', 'true')
    await expect(check.getByRole('link', { name: /Google/ })).toHaveCount(0)
    await expectNoA11yViolations(page)
    // Not signed in yet.
    await page.keyboard.press('Escape')
    await expect(page.getByRole('banner').getByRole('button', { name: 'Log in' })).toBeVisible()

    // The link keeps its token and comes back to the page, without it in the address.
    await page.goto(emailLink(`mock-confirm:${email}`, '/en/hub/defi'))
    const confirm = page.getByRole('dialog', { name: 'Confirm your email' })
    await expect(confirm).toBeVisible()
    await expect(page).toHaveURL(/\/en\/hub\/defi$/)
    await expectNoA11yViolations(page)
    await confirm.getByRole('button', { name: 'Continue' }).click()

    // Signed in, on to the username, the photo and the terms.
    await expect(page.getByRole('dialog', { name: 'Complete your profile' })).toBeVisible({
      timeout: SERVER_NAVIGATION_MS,
    })
    await expect(page).toHaveURL(/\/en\/hub\/defi$/)
  })

  test('an expired link offers a new one, or logging in (LA-43)', async ({ page }) => {
    await page.goto(emailLink('mock-confirm-expired', '/en'))
    const confirm = page.getByRole('dialog', { name: 'Confirm your email' })
    await confirm.getByRole('button', { name: 'Continue' }).click()
    await expect(confirm.getByText('This link has expired or was already used')).toBeVisible()

    await confirm.getByLabel('Email').fill(freshEmail())
    await confirm.getByRole('button', { name: 'Send a new link' }).click()
    await expect(confirm.getByRole('status')).toContainText('We sent a link to')

    await confirm.getByRole('button', { name: 'Log in' }).click()
    await expect(page.getByRole('dialog', { name: 'Log in to Asinko' })).toBeVisible()
  })

  test('a link spent once is expired the second time (LA-43)', async ({ page }) => {
    const email = freshEmail()
    await page.goto('/en/login?mode=signup')
    await page.getByLabel('Email').fill(email)
    await page.getByLabel('Password', { exact: true }).fill('long-enough')
    await page.getByRole('main').getByRole('button', { name: 'Create account' }).click()
    // The login page says it too, in place of the form.
    await expect(page.getByRole('main').getByRole('status')).toContainText(email)

    const link = emailLink(`mock-confirm:${email}`, '/en')
    await page.goto(link)
    await page
      .getByRole('dialog', { name: 'Confirm your email' })
      .getByRole('button', { name: 'Continue' })
      .click()
    await expect(page.getByRole('dialog', { name: 'Complete your profile' })).toBeVisible({
      timeout: SERVER_NAVIGATION_MS,
    })

    await page.context().clearCookies({ name: 'asinko-session' })
    await page.goto(link)
    const again = page.getByRole('dialog', { name: 'Confirm your email' })
    await again.getByRole('button', { name: 'Continue' }).click()
    await expect(again.getByText('This link has expired or was already used')).toBeVisible()
  })

  test('logging in before confirming says so, and sends the link again (LA-44)', async ({
    page,
  }) => {
    const email = freshEmail()
    await page.goto('/en')
    await signUpFromTheModal(page, email)
    await expect(page.getByRole('dialog', { name: 'Check your email' })).toBeVisible()
    await page.keyboard.press('Escape')

    await page.getByRole('banner').getByRole('button', { name: 'Log in' }).click()
    const login = page.getByRole('dialog', { name: 'Log in to Asinko' })
    await login.getByLabel('Email').fill(email)
    await login.getByLabel('Password', { exact: true }).fill('long-enough')
    await login.getByRole('button', { name: 'Log in' }).click()
    await expect(login.getByRole('alert')).toContainText('Confirm your email first.')
    await login.getByRole('button', { name: 'Send it again' }).click()

    const check = page.getByRole('dialog', { name: 'Check your email' })
    await expect(check.getByRole('status')).toContainText(`We sent a new link to ${email}`)
  })
})
