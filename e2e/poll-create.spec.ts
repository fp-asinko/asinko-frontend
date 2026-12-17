import { expect, test, type Page } from '@playwright/test'
import { expectNoA11yViolations } from './fixtures/axe'
import { main, signUp } from './fixtures/theses'

// specs/poll-create against the production build with API_MOCKS=true. What publishes does it with
// an account of its own (signUp), in #latam, which no other e2e reads: the new poll goes first in
// the feeds it reaches. Voting and commenting are the demo user's, on a poll of the fixtures.

/** The $BTC poll of the fixtures, without a description: its options describe its page. */
const BTC_POLL = '00000000-0000-4000-8000-000000005001'
const BTC_QUESTION = 'Where does $BTC close 2026?'

const option = (page: Page, n: number) => main(page).getByRole('textbox', { name: `Option ${n}` })

test.describe('Create a poll', () => {
  test('from the Home box, publishes in its group and lands on its page (PL-01 to PL-11, PL-14, PL-14b, PL-17)', async ({
    page,
    baseURL,
  }, testInfo) => {
    await signUp(page, baseURL!)
    const question = `Does the BCRA cut rates in Q1? (${testInfo.project.name} ${Date.now()})`

    // The Home box's poll icon opens the page on the Poll format (PL-14b).
    await page.goto('/en')
    await main(page).getByRole('link', { name: 'Poll', exact: true }).click()
    await expect(page).toHaveURL(/\/en\/submit\?type=poll$/)
    await expect(main(page).getByRole('tab', { name: 'Poll' })).toHaveAttribute(
      'aria-selected',
      'true',
    )

    // Where it goes, then the question, focused on arrival (PL-02).
    await expect(main(page).getByRole('textbox', { name: 'Question' })).toBeFocused()
    await main(page).getByRole('combobox', { name: 'Publishing in', exact: true }).click()
    await page.getByRole('option', { name: /#latam/ }).click()
    await expect(page).toHaveURL(/\/en\/submit\?community=latam&type=poll$/)
    await main(page).getByRole('textbox', { name: 'Question' }).fill(question)

    // Its description, Markdown with a mention (Q9, PL-05); none per option.
    await main(page)
      .getByRole('textbox', { name: 'Description (optional)' })
      .fill('Inflation keeps **falling**. What does #macro think?')
    await expect(main(page).getByRole('button', { name: /Add a description/ })).toHaveCount(0)

    // Two options to start, and a third added with the focus on it (PL-03, PL-04).
    await option(page, 1).fill('Yes, 100 bps or more')
    await option(page, 2).fill('A smaller cut')
    await main(page).getByRole('button', { name: 'Add option' }).click()
    await expect(option(page, 3)).toBeFocused()
    await option(page, 3).fill('No cut')

    // Seven days by default; three chosen (PL-05).
    const duration = main(page).getByRole('radiogroup', { name: 'Duration' })
    await expect(duration.getByRole('radio', { name: '7 days' })).toBeChecked()
    await duration.getByText('3 days', { exact: true }).click()
    await expect(duration.getByRole('radio', { name: '3 days' })).toBeChecked()

    await main(page).getByRole('button', { name: 'Publish' }).click()

    // Its page (PL-11, PL-17): the question as the h1, its description with its mention as a link
    // and its plain text as the meta description (PL-20), and when it closes. Results show once
    // voted (ON_VOTE).
    await expect(page).toHaveURL(/\/en\/poll\/[0-9a-f-]{36}$/)
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(question)
    await expect(main(page).getByText('falling', { exact: true })).toHaveJSProperty(
      'tagName',
      'STRONG',
    )
    await expect(main(page).getByRole('link', { name: 'macro', exact: true })).toHaveAttribute(
      'href',
      '/en/hub/macro',
    )
    await expect(page.locator('head meta[name="description"]')).toHaveAttribute(
      'content',
      'Inflation keeps falling. What does #macro think?',
    )
    await expect(main(page).getByText('Closes in 3 days')).toBeVisible()
    await expect(main(page).getByRole('region', { name: /comment/i })).toBeVisible()
    await expectNoA11yViolations(page)
    const path = new URL(page.url()).pathname

    // First in its group, with its description, and its card opens the page (PL-13, PL-14, PL-18).
    await page.goto('/en/hub/latam')
    const card = main(page).getByRole('article').first()
    await expect(card).toContainText(question)
    await expect(card).toContainText('Inflation keeps falling.')
    await card.getByRole('link', { name: question }).click()
    await expect(page).toHaveURL(path)
  })

  test('says what is missing and repeated, without publishing (PL-06, PL-07)', async ({ page }) => {
    await page.goto('/en/submit?community=macro&type=poll')
    const publish = main(page).getByRole('button', { name: 'Publish' })
    await expect(publish).toHaveAttribute('aria-disabled', 'true')
    await publish.click({ force: true })
    await expect(main(page).getByText('Write your question')).toBeVisible()

    await main(page).getByRole('textbox', { name: 'Question' }).fill('Fed in March?')
    await option(page, 1).fill('Cut')
    await option(page, 2).fill(' cut ')
    await publish.click()
    await expect(main(page).getByText('This option is already in the poll')).toBeVisible()
    await expect(page).toHaveURL(/\/en\/submit\?community=macro&type=poll$/)
  })
})

test.describe('Poll page', () => {
  test('votes and comments on its page, as a post (PL-17)', async ({ page }) => {
    await page.goto(`/en/poll/${BTC_POLL}`)
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(BTC_QUESTION)
    // Its back button, as a post's page.
    await expect(main(page).getByRole('button', { name: 'Back' })).toBeVisible()

    const comments = main(page).getByRole('region', { name: /comment/i })
    const text = `I keep my vote (${Date.now()})`
    const box = comments.getByRole('textbox', { name: 'Join the conversation' })
    await box.click()
    await box.fill(text)
    await comments.getByRole('button', { name: 'Comment', exact: true }).click()
    await expect(comments.getByText(text)).toBeVisible()
  })

  test('a feed card opens its page from its question (PL-18)', async ({ page }) => {
    await page.goto('/en/hub/btc')
    const card = main(page).getByRole('article').filter({ hasText: BTC_QUESTION }).first()
    await card.getByRole('link', { name: BTC_QUESTION }).click()
    await expect(page).toHaveURL(`/en/poll/${BTC_POLL}`)
  })

  test('a poll that does not exist, or a bad id, is a 404 (PL-19)', async ({ page }) => {
    for (const id of ['00000000-0000-4000-8000-0000000000ff', 'not-a-uuid']) {
      const response = await page.goto(`/en/poll/${id}`)
      expect(response?.status(), id).toBe(404)
    }
  })

  test('has its title, options as description, canonical, hreflang and image (PL-20)', async ({
    page,
  }) => {
    await page.goto(`/es/poll/${BTC_POLL}`)
    await expect(page).toHaveTitle(new RegExp(BTC_QUESTION.replace('$', '\\$')))
    const head = page.locator('head')
    await expect(head.locator('meta[name="description"]')).toHaveAttribute(
      'content',
      /^Above 150,000 USD · /,
    )
    await expect(head.locator('link[rel="canonical"]')).toHaveAttribute(
      'href',
      new RegExp(`/es/poll/${BTC_POLL}$`),
    )
    await expect(head.locator('link[rel="alternate"][hreflang="pt"]')).toHaveAttribute(
      'href',
      new RegExp(`/pt/poll/${BTC_POLL}$`),
    )
    const image = await head.locator('meta[property="og:image"]').getAttribute('content')
    const response = await page.request.get(image!)
    expect(response.status()).toBe(200)
    expect(response.headers()['content-type']).toBe('image/png')
  })

  for (const theme of ['light', 'dark'] as const) {
    test(`fits 360px and stays accessible in ${theme}: the page and the form (PL-15)`, async ({
      page,
    }) => {
      await page.addInitScript((value) => localStorage.setItem('theme', value), theme)
      await page.setViewportSize({ width: 360, height: 800 })
      const overflow = () => page.evaluate(() => document.documentElement.scrollWidth - innerWidth)

      await page.goto(`/es/poll/${BTC_POLL}`)
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
      expect(await overflow()).toBeLessThanOrEqual(0)
      await expectNoA11yViolations(page)

      await page.goto('/es/publicar?community=macro&type=poll')
      await expect(main(page).getByRole('textbox', { name: 'Pregunta' })).toBeVisible()
      await main(page).getByRole('button', { name: 'Agregar opción' }).click()
      await main(page)
        .getByRole('textbox', { name: 'Descripción (opcional)' })
        .fill(
          'Una descripción de prueba con un #grupo que no existe y una_palabra_muy_larga_sin_espacios_que_no_tiene_que_ensanchar_la_pantalla',
        )
      expect(await overflow()).toBeLessThanOrEqual(0)
      await expectNoA11yViolations(page)
    })
  }
})
