import { expect, test, type Locator, type Page } from '@playwright/test'
import { expectNoA11yViolations } from './fixtures/axe'
import { asGuest } from './fixtures/settings'

// specs/onboarding against the production build with API_MOCKS=true. Revision 3: the questions,
// then people and groups in the identity's order (R3-1), and the bar of four (the profile is the
// first). The demo user has no display name, so it shows with an alias: questions, groups, people. It never
// saves answers here, so "Answer 3 questions" stays in its profile (e2e/profile-showcase.spec.ts).
// The paths that save answers sign up an account of their own; joining and following, as the mocks
// take them only from the demo, are in the demo's path.

const NEXT = '/en/user/demo'
const start = (step = 'questions') => `/en/onboarding?step=${step}&next=${encodeURIComponent(NEXT)}`
const main = (page: Page) => page.getByRole('main')
const progress = (scope: Locator) => scope.getByRole('progressbar', { name: 'Your progress' })

/** A username no other test (nor another run) has, as e2e/auth.spec.ts. */
const freshUsername = (prefix: string) =>
  `${prefix}_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`

/** Answers the questions so only two show ("A few years" hides the third), sees the hint, redoes. */
async function answerQuestions(scope: Locator) {
  const see = scope.getByRole('button', { name: 'See my hint' })
  await expect(see).toHaveAttribute('aria-disabled', 'true')
  const first = scope.getByRole('radiogroup', { name: 'How long have you been investing?' })
  // "Just starting" brings its own question; "A few years" takes it away, with its answer (OB3-05).
  await first.getByRole('radio', { name: 'Just starting' }).click()
  await expect(scope.getByRole('radiogroup', { name: 'What do you want first?' })).toBeVisible()
  await first.getByRole('radio', { name: 'A few years' }).click()
  await expect(scope.getByRole('radiogroup', { name: 'What do you want first?' })).toHaveCount(0)
  await scope
    .getByRole('radiogroup', { name: 'What interests you most?' })
    .getByRole('radio', { name: 'Crypto' })
    .click()
  await see.click()
  const hint = scope.getByRole('heading', { name: 'You resemble a great investor' })
  await expect(hint).toBeFocused()
  // Redo goes back with the answers, the focus on the first one, and saves again (OB3-07b).
  await scope.getByRole('button', { name: 'Redo' }).click()
  await expect(first.getByRole('radio', { name: 'A few years' })).toBeChecked()
  await expect(first.getByRole('radio', { name: 'A few years' })).toBeFocused()
  await see.click()
  await expect(hint).toBeFocused()
  await scope.getByRole('button', { name: 'Continue' }).click()
}

test.describe('The onboarding (specs/onboarding revision 3)', () => {
  test('with an alias: questions, groups for the answers, then people, and the new profile (OB3-02, OB3-05 to OB3-16)', async ({
    page,
    baseURL,
  }) => {
    const username = freshUsername('alias')
    await asGuest(page.context(), baseURL)
    await page.goto('/en/login?mode=signup')
    await page.getByLabel('Email').fill(`${username}@asinko.dev`)
    await page.getByLabel('Password', { exact: true }).fill('long-enough')
    await main(page).getByRole('button', { name: 'Create account' }).click()
    await expect(page).toHaveURL(/\/en\/welcome/)
    await expect(page.getByLabel('Username')).toHaveValue(username)
    // By email, an alias (OB3-02).
    await expect(main(page).getByRole('radio', { name: 'With an alias' })).toBeChecked()
    await page.getByRole('checkbox', { name: /I’m 18 or older/ }).click()
    await main(page).getByRole('button', { name: 'Continue', exact: true }).click()

    await expect(page).toHaveURL(/\/en\/onboarding\?/)
    await expect(progress(main(page))).toHaveAttribute('aria-valuetext', 'Step 2 of 4')
    await expect(main(page).getByRole('heading', { level: 1 })).toHaveText('Tell us about you')
    await answerQuestions(main(page))

    // With an alias, the groups before the people (R3-1), the ones for your answers first.
    await expect(progress(main(page))).toHaveAttribute('aria-valuetext', 'Step 3 of 4')
    await expect(main(page).getByRole('heading', { level: 1 })).toHaveText('Join your groups')
    await expect(main(page).getByRole('heading', { name: 'For you' })).toBeVisible()
    await expect(main(page).getByRole('heading', { name: 'More groups' })).toBeVisible()
    await main(page).getByRole('link', { name: 'Skip for now' }).click()

    await expect(progress(main(page))).toHaveAttribute('aria-valuetext', 'Step 4 of 4')
    await expect(main(page).getByRole('heading', { level: 1 })).toHaveText(
      'People who get it right',
    )
    await main(page).getByRole('button', { name: 'Skip for now' }).click()
    await expect(page).toHaveURL(new RegExp(`/en/user/${username}$`))
    // Answered: the profile does not offer the questions again (OB3-19).
    await expect(page.getByRole('button', { name: 'Answer the questions' })).toHaveCount(0)
  })

  test('with your name, in the modal: questions, people, then groups, with the preview on the side (OB3-02, OB3-09, OB3-14, OB3-17, OB3-18)', async ({
    page,
    baseURL,
  }, testInfo) => {
    await asGuest(page.context(), baseURL)
    await page.goto('/en/hub/defi')
    await page.getByRole('banner').getByRole('button', { name: 'Log in' }).click()
    await page.getByRole('button', { name: 'Create an account' }).click()
    const username = freshUsername('real')
    await page.getByLabel('Email').fill(`${username}@asinko.dev`)
    await page.getByLabel('Password', { exact: true }).fill('long-enough')
    await page.getByRole('dialog').getByRole('button', { name: 'Create account' }).click()

    const profile = page.getByRole('dialog', { name: 'Complete your profile' })
    await expect(profile).toBeVisible()
    // The first step, in the wide modal with its panel (R3-12).
    await expect(progress(profile)).toHaveAttribute('aria-valuetext', 'Step 1 of 4')
    await expectNoA11yViolations(page)
    await profile.getByRole('radio', { name: 'With your name' }).click()
    await profile.getByLabel('Name', { exact: true }).fill('Real Trader')
    // The preview follows what is written (OB3-03).
    await expect(profile.getByRole('figure').filter({ visible: true })).toContainText('Real Trader')
    await profile.getByRole('checkbox', { name: /I’m 18 or older/ }).click()
    await profile.getByRole('button', { name: 'Continue', exact: true }).click()

    const dialog = page.getByRole('dialog')
    await expect(dialog.getByRole('heading', { name: 'Tell us about you' })).toBeFocused()
    await expect(progress(dialog)).toHaveAttribute('aria-valuetext', 'Step 2 of 4')
    // The dark panel, from lg (OB3-17).
    const desktop = testInfo.project.name === 'desktop'
    const aside = dialog.getByRole('complementary', { name: 'Your preview' })
    if (desktop) await expect(aside).toContainText('Three questions, one hint.')
    else await expect(aside).toBeHidden()
    await answerQuestions(dialog)

    await expect(dialog.getByRole('heading', { name: 'People who get it right' })).toBeFocused()
    await expect(progress(dialog)).toHaveAttribute('aria-valuetext', 'Step 3 of 4')
    if (desktop) await expect(aside).toContainText('Follow someone and you’ll see what they post')
    // "Skip for now" until you follow someone (OB3-16).
    await dialog.getByRole('button', { name: 'Skip for now' }).click()

    await expect(dialog.getByRole('heading', { name: 'Join your groups' })).toBeFocused()
    await expect(progress(dialog)).toHaveAttribute('aria-valuetext', 'Step 4 of 4')
    if (desktop)
      await expect(aside).toContainText('Join a group and you’ll see what’s posted here.')
    await dialog.getByRole('button', { name: 'Skip for now' }).click()
    await expect(page.getByRole('dialog')).toHaveCount(0)
    // Opened from the bar: the new profile (specs/signup-landing SL-01).
    await expect(page).toHaveURL(new RegExp(`/en/user/${username}$`))
  })

  test('skips every step without saving and ends where it was going (OB3-06, OB3-08, OB3-13, OB3-16)', async ({
    page,
  }) => {
    await page.goto(start())
    await expect(progress(main(page))).toHaveAttribute('aria-valuetext', 'Step 2 of 4')
    await expect(main(page).getByRole('link', { name: 'Back' })).toHaveCount(0)
    // Tapped early, "See my hint" says what it waits for (OB3-06). aria-disabled: Playwright
    // takes it as disabled (testing.md § Reglas).
    await main(page).getByRole('button', { name: 'See my hint' }).click({ force: true })
    await expect(
      main(page).getByText('Answer every question to see your hint, or skip this step.'),
    ).toBeVisible()
    await main(page).getByRole('button', { name: 'Skip', exact: true }).click()

    // With an alias, the groups before the people (R3-1).
    await expect(progress(main(page))).toHaveAttribute('aria-valuetext', 'Step 3 of 4')
    await expect(main(page).getByRole('heading', { level: 1 })).toHaveText('Join your groups')
    await main(page).getByRole('link', { name: 'Skip for now' }).click()
    await expect(progress(main(page))).toHaveAttribute('aria-valuetext', 'Step 4 of 4')
    await expect(main(page).getByRole('heading', { level: 1 })).toHaveText(
      'People who get it right',
    )
    // Back goes to the groups, in the identity's order.
    await main(page).getByRole('link', { name: 'Back' }).click()
    await expect(progress(main(page))).toHaveAttribute('aria-valuetext', 'Step 3 of 4')
    await main(page).getByRole('link', { name: 'Skip for now' }).click()
    await main(page).getByRole('button', { name: 'Skip for now' }).click()
    await expect(page).toHaveURL(new RegExp(`${NEXT}$`))
  })

  test('a long list scrolls inside the modal and its end stays in reach (R3-12)', async ({
    page,
  }, testInfo) => {
    // The fixed height and its two columns are from lg: on a laptop 700 px tall, the people's
    // list used to push "Finish" off the bottom.
    test.skip(testInfo.project.name !== 'desktop', 'the fixed height is from lg')
    await page.setViewportSize({ width: 1366, height: 700 })
    await page.goto('/en/user/demo')
    await page.getByRole('button', { name: 'Find people' }).click()
    const onboarding = page.getByRole('dialog', { name: 'People who get it right' })
    await expect(onboarding.getByRole('list').first()).toBeVisible()
    await expect(onboarding.getByRole('button', { name: /finish|skip/i }).last()).toBeInViewport({
      ratio: 1,
    })
  })

  test('skips it all from any step (OB-12)', async ({ page }) => {
    await page.goto(start('people'))
    await main(page).getByRole('button', { name: 'Skip all' }).click()
    await expect(page).toHaveURL(new RegExp(`${NEXT}$`))
  })

  test('never leaves the site, whatever next says (security.md § 5)', async ({ page }) => {
    await page.goto(`/en/onboarding?step=people&next=${encodeURIComponent('//evil.example')}`)
    await main(page).getByRole('button', { name: 'Skip all' }).click()
    await expect(page).toHaveURL(/\/en$/)
  })

  test('an old link to the topics lands on the questions (R3-1)', async ({ page }) => {
    await page.goto(`/en/onboarding?step=interests&topics=crypto&next=${encodeURIComponent(NEXT)}`)
    await expect(main(page).getByRole('heading', { level: 1 })).toHaveText('Tell us about you')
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

  test('speaks Spanish and Portuguese (OB3-20)', async ({ page }) => {
    await page.goto(`/es/onboarding?next=${encodeURIComponent('/es')}`)
    await expect(main(page).getByRole('heading', { level: 1 })).toHaveText('Cuéntanos de ti')
    await expect(
      main(page).getByRole('radiogroup', { name: '¿Cuánto llevas invirtiendo?' }),
    ).toBeVisible()
    await page.goto(`/pt/onboarding?step=people&next=${encodeURIComponent('/pt')}`)
    await expect(main(page).getByRole('heading', { level: 1 })).toHaveText('Pessoas que acertam')
    // With an alias, the people are the last step.
    await expect(main(page).getByRole('button', { name: 'Concluir' })).toBeVisible()
  })

  for (const theme of ['light', 'dark'] as const) {
    test(`fits 360px and stays accessible in ${theme} on every step of the page (OB3-21, OB3-22)`, async ({
      page,
    }) => {
      await page.addInitScript((value) => localStorage.setItem('theme', value), theme)
      await page.setViewportSize({ width: 360, height: 740 })
      for (const step of ['questions', 'groups', 'people']) {
        await page.goto(start(step))
        if (theme === 'dark') await expect(page.locator('html')).toHaveClass(/dark/)
        await expect(main(page).getByRole('heading', { level: 1 })).toBeFocused()
        const overflow = await page.evaluate(
          () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
        )
        expect(overflow).toBeLessThanOrEqual(0)
        await expectNoA11yViolations(page)
      }
    })

    test(`opens in the modal from "Answer 3 questions", joins, follows and stays accessible in ${theme} (OB3-11, OB3-15, OB3-19, OB3-22)`, async ({
      page,
    }, testInfo) => {
      await page.addInitScript((value) => localStorage.setItem('theme', value), theme)
      await page.goto(NEXT)
      await page
        .getByRole('region', { name: 'Complete your profile' })
        .getByRole('button', { name: 'Answer the questions' })
        .click()
      const dialog = page.getByRole('dialog')
      await expect(dialog.getByRole('heading', { name: 'Tell us about you' })).toBeFocused()
      await expect(progress(dialog)).toHaveAttribute('aria-valuetext', 'Step 2 of 4')
      await expectNoA11yViolations(page)

      await dialog.getByRole('button', { name: 'Skip', exact: true }).click()
      await expect(dialog.getByRole('heading', { name: 'Join your groups' })).toBeFocused()
      await expectNoA11yViolations(page)
      // A row joins at once and says so (OB3-11); then Continue (OB3-13).
      const group = dialog.getByRole('button', { name: /^Join #/, pressed: false }).first()
      const handle = (await group.getAttribute('aria-label'))!
      await group.click()
      await expect(dialog.getByRole('button', { name: handle })).toHaveAttribute(
        'aria-pressed',
        'true',
      )
      if (testInfo.project.name === 'desktop') {
        await expect(dialog.getByRole('complementary', { name: 'Your preview' })).toContainText(
          /Your groups add up to/,
        )
      }
      await dialog.getByRole('button', { name: 'Continue' }).click()
      await expect(dialog.getByRole('heading', { name: 'People who get it right' })).toBeFocused()
      await expectNoA11yViolations(page)
      // Back keeps the identity's order and what was joined, without leaving the profile.
      await dialog.getByRole('button', { name: 'Back' }).click()
      await expect(dialog.getByRole('heading', { name: 'Join your groups' })).toBeFocused()
      await expect(dialog.getByRole('button', { name: handle })).toHaveAttribute(
        'aria-pressed',
        'true',
      )
      await dialog.getByRole('button', { name: 'Continue' }).click()

      const person = dialog.getByRole('button', { name: /^Follow @/, pressed: false }).first()
      const name = (await person.getAttribute('aria-label'))!
      await person.click()
      await expect(dialog.getByRole('button', { name })).toHaveAttribute('aria-pressed', 'true')
      await dialog.getByRole('button', { name: 'Finish' }).click()
      await expect(page.getByRole('dialog')).toHaveCount(0)
      await expect(page).toHaveURL(new RegExp(`${NEXT}$`))
    })
  }
})
