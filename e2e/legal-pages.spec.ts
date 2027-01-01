import { expect, test } from '@playwright/test'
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
