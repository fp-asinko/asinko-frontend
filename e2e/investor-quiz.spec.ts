import { expect, test, type Page } from '@playwright/test'
import { expectNoA11yViolations } from './fixtures/axe'
import { asGuest } from './fixtures/settings'
import { main, SERVER_NAVIGATION_MS, signUp } from './fixtures/theses'

// specs/investor-quiz against the production build with API_MOCKS=true: the simulation's content
// (50 questions, src/mocks/quiz.ts). The paths that answer sign up an account of their own, so each test has its
// own progress; the demo only reads. The 404 with the flag off is a unit test of the page
// (quiz-page.test.tsx): this build runs with the flag on (preview).

const progress = (page: Page) => main(page).getByRole('progressbar', { name: 'Your progress' })
const title = (page: Page) => main(page).getByRole('heading', { level: 1 })
/** The investors of the mock: the preview never names one (QZ-09). */
const INVESTOR =
  /Buffett|Druckenmiller|Burry|Icahn|Satoshi|Wolf of Wall Street|Jeppe|Pietari|Hamernik|Parry Jones/

/** Answers from question `from` to `to` with the 4th option (every question has 4 or 5). */
async function answer(page: Page, from: number, to: number) {
  for (let n = from; n <= to; n++) {
    await expect(progress(page)).toHaveAttribute('aria-valuetext', `Question ${n} of 50`)
    await main(page).getByRole('radio').nth(3).click()
    if (n < 50) {
      await expect(progress(page)).toHaveAttribute('aria-valuetext', `Question ${n + 1} of 50`)
    }
  }
}

test.describe('The investor quiz (specs/investor-quiz)', () => {
  test('asks a guest to log in and comes back (QZ-02)', async ({ page, baseURL }) => {
    await asGuest(page.context(), baseURL)
    await page.goto('/en/quiz')
    await expect(page).toHaveURL(/\/en\/login\?next=%2Fen%2Fquiz$/)
  })

  test('start, the preview, continue later, resume, finish and redo (QZ-03 to QZ-13)', async ({
    page,
    baseURL,
    isMobile,
  }) => {
    test.setTimeout(180_000) // 50 answers, each shown for a moment before going on.
    const username = await signUp(page, baseURL!)
    await page.goto('/en/quiz')

    // The cover, with the backend's total and the game notice (QZ-03, QZ-10).
    await expect(title(page)).toHaveText('Which great investor are you?')
    await expect(main(page).getByText('50 questions · about 10 minutes')).toBeVisible()
    await expect(main(page).getByText(/It’s a game/)).toBeVisible()
    // On a desktop the column brings the banner, the investors and who has taken it (QZ-22).
    if (!isMobile) {
      await expect(page.getByRole('region', { name: 'Which one are you?' })).toContainText(
        '10 great investors',
      )
      await expect(page.getByRole('region', { name: 'Who has taken it' })).toContainText(
        'Warren Buffett',
      )
      await expect(page.getByRole('region', { name: 'Your preview' })).toHaveCount(0)
    }
    await expectNoA11yViolations(page)
    await main(page).getByRole('button', { name: 'Start' }).click()
    if (!isMobile) {
      await expect(page.getByRole('region', { name: 'Which one are you?' })).toHaveCount(0)
    }

    // One question per screen, the focus on it, Previous disabled on the first (QZ-05, QZ-17).
    await expect(title(page)).toHaveText('Cuando compro algo, pienso en tenerlo años, no semanas.')
    await expect(title(page)).toBeFocused()
    await expect(main(page).getByRole('button', { name: 'Previous' })).toBeDisabled()
    await answer(page, 1, 4)
    await expect(main(page).getByText(/like this investor/)).toHaveCount(0)

    // Previous with the answer marked; changing it saves and goes on (QZ-07).
    await main(page).getByRole('button', { name: 'Previous' }).click()
    await expect(progress(page)).toHaveAttribute('aria-valuetext', 'Question 4 of 50')
    await expect(main(page).getByRole('radio', { name: 'Quite a lot', exact: true })).toBeChecked()
    await main(page).getByRole('radio', { name: 'Totally me' }).click()
    await expect(progress(page)).toHaveAttribute('aria-valuetext', 'Question 5 of 50')
    // Previous and Next, keeping the answer: nothing to save (QZ-07).
    await main(page).getByRole('button', { name: 'Previous' }).click()
    await main(page).getByRole('button', { name: 'Next' }).click()
    await expect(progress(page)).toHaveAttribute('aria-valuetext', 'Question 5 of 50')

    // The 5th answer brings the preview, never a name (QZ-09): above the question on a phone, in
    // the right column's panel on a desktop, which waited with the "?" until then.
    const panel = page.getByRole('region', { name: 'Your preview' })
    if (!isMobile) await expect(panel).toContainText('Who are you like?')
    // Under it, how to answer (QZ-23).
    if (!isMobile) {
      await expect(page.getByRole('region', { name: 'How to answer' })).toContainText(
        'There are no right answers',
      )
    }
    await answer(page, 5, 5)
    const where = isMobile ? main(page) : panel
    await expect(where.getByText(/You’re \d+% like this investor/)).toBeVisible()
    await expect(page.getByText(INVESTOR)).toHaveCount(0)
    await expectNoA11yViolations(page)

    // "Your profile" (continue later); its step in "Complete your profile" brings you back, on the
    // first open question (QZ-04, QZ-08, QZ-15).
    await main(page).getByRole('link', { name: 'Your profile' }).click()
    await expect(page).toHaveURL(new RegExp(`/en/user/${username}$`))
    await page
      .getByRole('region', { name: 'Complete your profile' })
      .getByRole('link', { name: 'Continue the quiz' })
      .click()
    // The quiz's page is dynamic and waits on its progress and its column: with the whole suite
    // running, more than 5 s (flaky on 2026-12-28).
    await expect(page).toHaveURL(/\/en\/quiz$/, { timeout: SERVER_NAVIGATION_MS })
    await expect(progress(page)).toHaveAttribute('aria-valuetext', 'Question 6 of 50')

    // The last answer brings the result (QZ-11).
    await answer(page, 6, 50)
    await expect(title(page)).toHaveText(INVESTOR)
    await expect(title(page)).toBeFocused()
    await expect(main(page).getByRole('heading', { name: 'You and your investor' })).toBeVisible()
    // The ranking: under the result on a phone, in the right column on a desktop, without the
    // banner (QZ-11).
    const ranking = page.getByRole('region', { name: 'Your ranking of look-alikes' })
    await expect(ranking).toBeVisible()
    await expect(ranking.getByRole('listitem').first()).toContainText(INVESTOR)
    if (!isMobile) {
      await expect(
        main(page).getByRole('region', { name: 'Your ranking of look-alikes' }),
      ).toBeHidden()
      await expect(page.getByRole('button', { name: /launch/i })).toHaveCount(0)
      await expect(page.getByRole('region', { name: 'Who has taken it' })).toBeVisible()
    }
    await expect(main(page).getByText(/It’s a game/)).toBeVisible()
    await expectNoA11yViolations(page)

    // Redo asks, deletes and goes to the first question (QZ-12).
    await main(page).getByRole('button', { name: 'Redo the quiz' }).click()
    const confirm = page.getByRole('alertdialog', { name: 'Redo the quiz?' })
    await confirm.getByRole('button', { name: 'Redo', exact: true }).click()
    await expect(confirm).toHaveCount(0)
    await expect(progress(page)).toHaveAttribute('aria-valuetext', 'Question 1 of 50')
    await expect(main(page).getByRole('radio', { checked: true })).toHaveCount(0)
  })

  test('the hint of the onboarding points to the quiz (QZ-14)', async ({ page, baseURL }) => {
    await signUp(page, baseURL!)
    await page.goto('/en/onboarding?step=questions')
    const scope = main(page)
    await scope
      .getByRole('radiogroup', { name: 'How long have you been investing?' })
      .getByRole('radio', { name: 'A few years' })
      .click()
    await scope
      .getByRole('radiogroup', { name: 'What interests you most?' })
      .getByRole('radio', { name: 'Crypto' })
      .click()
    await scope.getByRole('button', { name: 'See my hint' }).click()
    await expect(
      scope.getByText('To find out, complete the quiz from your profile, whenever you like.'),
    ).toBeVisible()
    await scope.getByRole('link', { name: /Full quiz 50 questions · about 10 minutes/ }).click()
    await expect(page).toHaveURL(/\/en\/quiz$/)
    await expect(title(page)).toHaveText('Which great investor are you?')
  })

  test('in Spanish and Portuguese, with the content in the page language (QZ-01, QZ-19)', async ({
    page,
  }) => {
    await page.goto('/es/cuestionario')
    await expect(title(page)).toHaveText('¿Qué gran inversor eres?')
    await expect(main(page).getByText('50 preguntas · unos 10 minutos')).toBeVisible()
    // Another locale's word goes to the page's (308).
    await page.goto('/pt/quiz')
    await expect(page).toHaveURL(/\/pt\/questionario$/)
    await expect(title(page)).toHaveText('Qual grande investidor é você?')
    await main(page).getByRole('button', { name: 'Começar' }).click()
    await expect(title(page)).toHaveText('Cuando compro algo, pienso en tenerlo años, no semanas.')
    await expect(main(page).getByRole('radio', { name: 'Totalmente eu' })).toBeVisible()
  })
})
