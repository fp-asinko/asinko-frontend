import { expect, test, type Page } from '@playwright/test'
import { expectNoA11yViolations } from './fixtures/axe'

// specs/launch-0104 § 1 against the production build with APP_ENV=preview and no
// LEGAL_PUBLISHED_ON: the pages show for review, with "Not published yet" as their date (LA-06).

const PAGES = [
  ['terms', 'Terms of Use'],
  ['privacy', 'Privacy Policy'],
  ['rules', 'Community Rules'],
  ['cookies', 'Cookie Policy'],
  ['risk', 'Risk Disclosure'],
] as const

// The tab's title follows the URL's language, the text staying in English (LA-03).
const TAB_TITLES: Record<string, Record<(typeof PAGES)[number][0], string>> = {
  en: Object.fromEntries(PAGES) as Record<(typeof PAGES)[number][0], string>,
  es: {
    terms: 'Términos de uso',
    privacy: 'Política de privacidad',
    rules: 'Reglas de la comunidad',
    cookies: 'Política de cookies',
    risk: 'Aviso de riesgos',
  },
  pt: {
    terms: 'Termos de uso',
    privacy: 'Política de privacidade',
    rules: 'Regras da comunidade',
    cookies: 'Política de cookies',
    risk: 'Aviso de riscos',
  },
}

const column = (page: Page) => page.getByRole('complementary', { name: 'Related' })

test.beforeEach(async ({ context, baseURL }) => {
  await context.addCookies([{ name: 'asinko-mock-guest', value: '1', url: baseURL! }])
})

test.describe('The legal pages (specs/launch-0104)', () => {
  for (const [slug, title] of PAGES) {
    test(`${title} opens without a session, in English in every language (LA-01 to LA-03)`, async ({
      page,
    }) => {
      for (const locale of ['en', 'es', 'pt']) {
        const response = await page.goto(`/${locale}/${slug}`)
        expect(response?.status()).toBe(200)
        await expect(page.getByRole('heading', { level: 1, name: title })).toBeVisible()
        await expect(page).toHaveTitle(new RegExp(`^${TAB_TITLES[locale]![slug]}`))
        await expect(page.getByRole('main')).toContainText('Not published yet')
        await expect(page.locator('html')).toHaveAttribute('lang', locale)
        await expect(page.getByRole('article')).toHaveAttribute('lang', 'en')
        // Every language's canonical is the English page (LA-07).
        await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
          'href',
          new RegExp(`/en/${slug}$`),
        )
      }
    })
  }

  test('a mention of another page links to it in the same language (LA-04)', async ({ page }) => {
    await page.goto('/es/terms')
    await page.getByRole('main').getByRole('link', { name: 'Privacy Policy' }).first().click()
    await expect(page).toHaveURL(/\/es\/privacy$/)
    await expect(page.getByRole('heading', { level: 1, name: 'Privacy Policy' })).toBeVisible()
  })

  for (const theme of ['light', 'dark'] as const) {
    test(`fit 360px and stay accessible in ${theme} (LA-08)`, async ({ page }) => {
      await page.addInitScript((value) => localStorage.setItem('theme', value), theme)
      await page.setViewportSize({ width: 360, height: 800 })
      for (const [slug, title] of PAGES) {
        await page.goto(`/en/${slug}`)
        await expect(page.getByRole('heading', { level: 1, name: title })).toBeVisible()
        const overflow = await page.evaluate(
          () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
        )
        expect(overflow).toBeLessThanOrEqual(0)
        await expectNoA11yViolations(page)
      }
    })
  }
})

// specs/legal-pages-polish: the Home's column, the header, the five documents, the notice and the
// index.
test.describe('Reading the legal pages (specs/legal-pages-polish)', () => {
  test('carry the Home’s right column on a wide screen (LP-01, LP-02)', async ({
    page,
    isMobile,
  }) => {
    test.skip(isMobile, 'The right column exists from 1024px')
    // Something to remember, so "Recently viewed" has a row.
    await page.goto('/en/hub/macro')
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
    for (const [slug] of PAGES) {
      await page.goto(`/en/${slug}`)
      await expect(column(page).getByRole('region', { name: 'Post well. Get paid.' })).toBeVisible()
      await expect(column(page).getByRole('region', { name: 'Recently viewed' })).toBeVisible()
    }
  })

  test('have no right column on a phone (LP-02)', async ({ page, isMobile }) => {
    test.skip(!isMobile, 'Only under lg')
    await page.goto('/en/privacy')
    await expect(page.getByRole('region', { name: 'Post well. Get paid.' })).toBeHidden()
  })

  test('move between the five documents from their pills (LP-05)', async ({ page }) => {
    await page.goto('/es/terms')
    const pills = page.getByRole('navigation', { name: 'Documentos legales' })
    await expect(pills.getByRole('link', { name: 'Términos de uso' })).toHaveAttribute(
      'aria-current',
      'page',
    )
    await pills.getByRole('link', { name: 'Política de privacidad' }).click()
    await expect(page).toHaveURL(/\/es\/privacy$/)
    await expect(page.getByRole('heading', { level: 1, name: 'Privacy Policy' })).toBeVisible()
    await expect(
      page
        .getByRole('navigation', { name: 'Documentos legales' })
        .getByRole('link', { name: 'Política de privacidad' }),
    ).toHaveAttribute('aria-current', 'page')
  })

  test('say the text is in English only outside /en (LP-07)', async ({ page }) => {
    await page.goto('/pt/cookies')
    await expect(page.getByText('Este documento está disponível apenas em inglês.')).toBeVisible()
    await page.goto('/en/cookies')
    await expect(page.getByText(/only available in English/)).toHaveCount(0)
  })

  test('open the index and go down to a section, not under the top bar (LP-08, LP-09)', async ({
    page,
  }) => {
    await page.goto('/en/privacy')
    const index = page.getByRole('button', { name: 'On this page' })
    await expect(index).toHaveAttribute('aria-expanded', 'false')
    await index.click()
    await page.getByRole('link', { name: '9. Your rights' }).click()
    await expect(page).toHaveURL(/#your-rights$/)
    const heading = page.getByRole('heading', { level: 2, name: '9. Your rights' })
    await expect(heading).toBeInViewport()
    const banner = await page.getByRole('banner').first().boundingBox()
    const top = (await heading.boundingBox())!.y
    // With room to breathe under the bar (scroll-mt-4).
    expect(top).toBeGreaterThanOrEqual(banner!.y + banner!.height + 8)
  })

  test('open straight at a section from its link (LP-09)', async ({ page }) => {
    await page.goto('/en/terms#contact')
    await expect(page.getByRole('heading', { level: 2, name: '18. Contact' })).toBeInViewport()
  })

  test('stay accessible with the index open (LP-12)', async ({ page }) => {
    await page.goto('/es/privacy')
    await page.getByRole('button', { name: 'En esta página' }).click()
    await expect(
      page.getByRole('link', { name: '1. Who is responsible for your data' }),
    ).toBeVisible()
    await expectNoA11yViolations(page)
  })
})
