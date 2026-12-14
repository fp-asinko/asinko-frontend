import { expect, test, type Page } from '@playwright/test'
import { expectNoA11yViolations } from './fixtures/axe'
import { asGuest } from './fixtures/settings'

// specs/onboarding against the production build with API_MOCKS=true, as the demo user (its
// memberships in the mocks do not change, so both projects can run it). The sign-up that lands
// in the modal is in e2e/auth.spec.ts and e2e/signup-landing.spec.ts (skipOnboardingInModal); the
// page stays for /welcome and for links (OB-01 rev. 2).

const NEXT = '/en/user/demo'
const start = (step = 'interests', extra = '') =>
  `/en/onboarding?step=${step}${extra}&next=${encodeURIComponent(NEXT)}`
const main = (page: Page) => page.getByRole('main')
const progress = (page: Page) => main(page).getByRole('progressbar', { name: 'Your progress' })

test.describe('The onboarding (specs/onboarding)', () => {
  test('goes through the three steps, keeps the topics going back, and ends where it was going (OB-02 to OB-10)', async ({
    page,
  }) => {
    await page.goto(start())
    await expect(progress(page)).toHaveAttribute('aria-valuetext', 'Step 1 of 3')
    await expect(main(page).getByRole('heading', { level: 1 })).toHaveText('What are you into?')
    await expect(main(page).getByRole('link', { name: 'Back' })).toHaveCount(0)

    // Continue waits for a topic (OB-05).
    const go = main(page).getByRole('button', { name: 'Continue' })
    await expect(go).toHaveAttribute('aria-disabled', 'true')
    // aria-disabled: Playwright takes it as disabled (testing.md § Reglas).
    await go.click({ force: true })
    await expect(
      main(page).getByText('Pick at least one topic to continue, or skip.'),
    ).toBeVisible()
    await expect(page).toHaveURL(/step=interests/)

    await main(page).getByText('Crypto', { exact: true }).click()
    await main(page).getByText('Macro', { exact: true }).click()
    await expect(main(page).getByRole('checkbox', { name: 'Crypto' })).toBeChecked()
    await go.click()

    // Step 2: groups for those topics, none joined (OB-06 to OB-08).
    await expect(page).toHaveURL(/step=groups&topics=crypto&topics=macro|step=groups.*topics=/)
    await expect(progress(page)).toHaveAttribute('aria-valuetext', 'Step 2 of 3')
    await expect(main(page).getByText('You haven’t joined any yet')).toBeVisible()
    const group = main(page).getByRole('listitem').first()
    await group.getByRole('button', { name: /^Join #/ }).click()
    const joined = group.getByRole('button', { name: /^Joined #/ })
    await expect(joined).toContainText('Joined')
    await expect(main(page).getByText('You joined 1 group')).toBeVisible()
    // Leaving is at once, without asking (D-07).
    await joined.click()
    await expect(page.getByRole('dialog')).toHaveCount(0)
    await group.getByRole('button', { name: /^Join #/ }).click()
    await expect(main(page).getByText('You joined 1 group')).toBeVisible()

    // Back keeps the topics picked (OB-02).
    await main(page).getByRole('link', { name: 'Back' }).click()
    await expect(progress(page)).toHaveAttribute('aria-valuetext', 'Step 1 of 3')
    await expect(main(page).getByRole('checkbox', { name: 'Crypto' })).toBeChecked()
    await expect(main(page).getByRole('checkbox', { name: 'Macro' })).toBeChecked()
    await main(page).getByRole('button', { name: 'Continue' }).click()
    await expect(progress(page)).toHaveAttribute('aria-valuetext', 'Step 2 of 3')
    await main(page).getByRole('link', { name: 'Continue' }).click()

    // Step 3: people with their accuracy, to follow (OB-09).
    await expect(progress(page)).toHaveAttribute('aria-valuetext', 'Step 3 of 3')
    await expect(
      main(page)
        .getByText(/% accuracy$/)
        .first(),
    ).toBeAttached()
    const person = main(page).getByRole('listitem').first()
    await person.getByRole('button', { name: /^Follow @/ }).click()
    await expect(person.getByRole('button', { name: /^Following @/ })).toBeVisible()

    // Finish ends where the sign-up was going (OB-10, OB-11).
    await main(page).getByRole('button', { name: 'Finish' }).click()
    await expect(page).toHaveURL(new RegExp(`${NEXT}$`))
  })

  test('skips straight to the second step, and skips it all from anywhere (OB-04, OB-12)', async ({
    page,
  }) => {
    await page.goto(start())
    await main(page).getByRole('link', { name: 'Skip', exact: true }).click()
    await expect(progress(page)).toHaveAttribute('aria-valuetext', 'Step 2 of 3')
    expect(new URL(page.url()).searchParams.get('topics')).toBeNull()

    await main(page).getByRole('button', { name: 'Skip all' }).click()
    await expect(page).toHaveURL(new RegExp(`${NEXT}$`))
  })

  test('never leaves the site, whatever next says (security.md § 5)', async ({ page }) => {
    await page.goto(`/en/onboarding?step=people&next=${encodeURIComponent('//evil.example')}`)
    await main(page).getByRole('button', { name: 'Skip all' }).click()
    await expect(page).toHaveURL(/\/en$/)
  })

  test('opens in the modal from "Complete your profile", goes through its steps and stays (OB-13 rev. 2, R2-3)', async ({
    page,
  }) => {
    // The demo has its three groups in the mocks: only "Find people" is offered, on step 3.
    await page.goto(NEXT)
    await page
      .getByRole('region', { name: 'Complete your profile' })
      .getByRole('button', { name: 'Find people' })
      .click()
    const dialog = page.getByRole('dialog')
    const bar = dialog.getByRole('progressbar', { name: 'Your progress' })
    await expect(dialog.getByRole('heading', { name: 'People who get it right' })).toBeFocused()
    await expect(bar).toHaveAttribute('aria-valuetext', 'Step 3 of 3')
    await expectNoA11yViolations(page)

    // Back to the topics, without leaving the profile.
    await dialog.getByRole('button', { name: 'Back' }).click()
    await expect(dialog.getByRole('heading', { name: 'Groups for you' })).toBeFocused()
    await dialog.getByRole('button', { name: 'Back' }).click()
    await expect(dialog.getByRole('heading', { name: 'What are you into?' })).toBeFocused()
    await expect(bar).toHaveAttribute('aria-valuetext', 'Step 1 of 3')
    await expectNoA11yViolations(page)

    await dialog.getByText('Crypto', { exact: true }).click()
    await expect(dialog.getByRole('checkbox', { name: 'Crypto' })).toBeChecked()
    await dialog.getByRole('button', { name: 'Continue' }).click()
    await expect(dialog.getByRole('heading', { name: 'Groups for you' })).toBeFocused()
    // Back keeps the pick.
    await dialog.getByRole('button', { name: 'Back' }).click()
    await expect(dialog.getByRole('checkbox', { name: 'Crypto' })).toBeChecked()
    await dialog.getByRole('button', { name: 'Continue' }).click()
    await dialog.getByRole('button', { name: 'Continue' }).click()
    await expect(dialog.getByRole('heading', { name: 'People who get it right' })).toBeFocused()

    await dialog.getByRole('button', { name: 'Finish' }).click()
    await expect(page.getByRole('dialog')).toHaveCount(0)
    await expect(page).toHaveURL(new RegExp(`${NEXT}$`))
  })

  test('asks a guest to log in first, coming back to it (OB-03)', async ({
    context,
    baseURL,
    page,
  }) => {
    await asGuest(context, baseURL)
    await page.goto(start('groups'))
    await expect(page).toHaveURL(/\/en\/login\?next=%2Fen%2Fonboarding/)
  })

  test('speaks Spanish and Portuguese, topics included (OB-15)', async ({ page }) => {
    await page.goto(`/es/onboarding?next=${encodeURIComponent('/es')}`)
    await expect(main(page).getByRole('heading', { level: 1 })).toHaveText('¿Qué te interesa?')
    await expect(
      main(page).getByRole('checkbox', { name: 'Inteligencia artificial' }),
    ).toBeAttached()
    await page.goto(`/pt/onboarding?step=people&next=${encodeURIComponent('/pt')}`)
    await expect(main(page).getByRole('heading', { level: 1 })).toHaveText('Pessoas que acertam')
    await expect(main(page).getByRole('button', { name: 'Concluir' })).toBeVisible()
  })

  for (const theme of ['light', 'dark'] as const) {
    test(`fits 360px and stays accessible in ${theme} on every step (OB-15, OB-16)`, async ({
      page,
    }) => {
      await page.addInitScript((value) => localStorage.setItem('theme', value), theme)
      await page.setViewportSize({ width: 360, height: 740 })
      for (const step of ['interests', 'groups', 'people']) {
        await page.goto(start(step, step === 'interests' ? '' : '&topics=crypto'))
        if (theme === 'dark') await expect(page.locator('html')).toHaveClass(/dark/)
        await expect(main(page).getByRole('heading', { level: 1 })).toBeFocused()
        const overflow = await page.evaluate(
          () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
        )
        expect(overflow).toBeLessThanOrEqual(0)
        await expectNoA11yViolations(page)
      }
    })
  }
})
