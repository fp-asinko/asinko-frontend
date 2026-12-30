import { expect, test } from '@playwright/test'

// specs/launch-0104 § 1.7 and § 1.8 against the production build without LEGAL_PUBLISHED_ON: the
// pages are not published, so the phrase shows and no link leads to them (LA-13). With a date,
// the same strip links the five (legal-strip.test.tsx).

test.beforeEach(async ({ context, baseURL }) => {
  await context.addCookies([{ name: 'asinko-mock-guest', value: '1', url: baseURL! }])
})

test('the Home ends with "Not financial advice" for a visitor, without links to unpublished pages (LA-13, LA-15)', async ({
  page,
}) => {
  await page.goto('/en')
  const footer = page.getByRole('contentinfo')
  await footer.scrollIntoViewIfNeeded()
  await expect(footer).toHaveText(/Not financial advice\. Investing involves risk of loss\./)
  await expect(footer.getByRole('link')).toHaveCount(0)
  await expect(page.locator('a[href$="/terms"], a[href$="/privacy"]')).toHaveCount(0)
})

test('the phrase is in English in every language (LA-18)', async ({ page }) => {
  await page.goto('/es')
  await expect(page.getByRole('contentinfo')).toContainText('Not financial advice.')
})
