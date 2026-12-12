import { expect, test, type Page } from '@playwright/test'
import { collectConsoleErrors, expectNoA11yViolations } from './fixtures/axe'

// specs/search SR-29: from the bar to an asset, a group and a person; Enter to the results and
// their tabs; $TICKER; recents; keyboard. Mobile and desktop, the three locales.

/** The search there is at this size: the top bar's pill, or the bottom bar's item on a phone. */
const opener = (page: Page, name = 'Search') =>
  page.getByRole('button', { name, exact: true }).filter({ visible: true }).first()
const field = (page: Page, name = 'Search') => page.getByRole('combobox', { name })

async function openSearch(page: Page, name = 'Search') {
  await opener(page, name).click()
  await expect(field(page, name)).toBeFocused()
}

test.describe('search (specs/search)', () => {
  test('from the bar to a group, an asset and a person (SR-06, SR-13)', async ({ page }) => {
    const errors = collectConsoleErrors(page)
    await page.goto('/en')

    await openSearch(page)
    await field(page).fill('de')
    await page.getByRole('option', { name: /#defi/ }).click()
    await expect(page).toHaveURL(/\/en\/hub\/defi$/)

    await openSearch(page)
    await field(page).fill('bt')
    await page.getByRole('option', { name: /\$BTC Bitcoin/ }).click()
    await expect(page).toHaveURL(/\/en\/asset\/BTC$/)

    await openSearch(page)
    await field(page).fill('maria')
    await page.getByRole('option', { name: /María Ruiz/ }).click()
    await expect(page).toHaveURL(/\/en\/user\/maria$/)
    expect(errors).toEqual([])
  })

  test('Enter opens the results, and the tabs change them (SR-10, SR-17, SR-18)', async ({
    page,
  }) => {
    await page.goto('/en')
    await openSearch(page)
    await field(page).fill('de')
    await field(page).press('Enter')
    await expect(page).toHaveURL(/\/en\/search\?q=de$/)
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Results for “de”')

    const tabs = page.getByRole('navigation', { name: 'Result types' })
    await expect(tabs.getByRole('link', { name: 'All' })).toHaveAttribute('aria-current', 'page')
    await tabs.getByRole('link', { name: 'Groups' }).click()
    await expect(page).toHaveURL(/\/en\/search\?q=de&type=groups$/)
    await expect(tabs.getByRole('link', { name: 'Groups' })).toHaveAttribute('aria-current', 'page')
    await expect(page.getByRole('main').getByRole('link', { name: /#defi/ })).toBeVisible()

    await tabs.getByRole('link', { name: 'Posts' }).click()
    await expect(page).toHaveURL(/type=posts$/)
    await expect(page.getByRole('main').getByRole('article').first()).toBeVisible()
  })

  test('$TICKER and Enter open that asset’s results (SR-10, SR-19)', async ({ page }) => {
    await page.goto('/en')
    await openSearch(page)
    await field(page).fill('$btc')
    await expect(page.getByRole('option', { name: /\$BTC/ })).toBeVisible()
    await field(page).press('Enter')
    await expect(page).toHaveURL(/\/en\/search\?asset=BTC$/)
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Results for $BTC')
    await expect(page.getByRole('link', { name: /See the asset’s page/ })).toHaveAttribute(
      'href',
      '/en/asset/BTC',
    )
    await expect(page.getByRole('main').getByRole('article').first()).toBeVisible()
  })

  test('keeps recents, removes one and clears them (SR-14, SR-15, SR-16)', async ({ page }) => {
    await page.goto('/en')
    await openSearch(page)
    await field(page).fill('oro')
    await field(page).press('Enter')
    await expect(page).toHaveURL(/q=oro$/)

    await openSearch(page)
    await field(page).fill('bt')
    await page.getByRole('option', { name: /\$BTC/ }).click()
    await expect(page).toHaveURL(/\/en\/asset\/BTC$/)

    await openSearch(page)
    const options = page.getByRole('option')
    await expect(options).toHaveCount(2)
    await expect(options.first()).toContainText('$BTC')
    await expect(options.nth(1)).toContainText('oro')

    // The keyboard removes the highlighted one with Delete.
    await field(page).press('ArrowDown')
    await field(page).press('Delete')
    await expect(options).toHaveCount(1)
    await expect(options.first()).toContainText('oro')

    await page.getByRole('button', { name: 'Clear history' }).click()
    await expect(options).toHaveCount(0)
    await expect(
      page.getByText('Search assets ($), groups (#), people (@) and posts'),
    ).toBeVisible()
  })

  test('works with the keyboard alone (SR-04, SR-10, SR-27)', async ({ page, isMobile }) => {
    test.skip(isMobile, 'A phone has no keyboard to walk the bar with')
    await page.goto('/en')
    const pill = opener(page)
    await pill.focus()
    // What is typed on the pill before the panel arrives is not lost.
    await page.keyboard.type('de')
    await expect(field(page)).toHaveValue('de')
    await expect(page.getByRole('option', { name: /#defi/ })).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(page.getByRole('option')).toHaveCount(0)
    await expect(field(page)).toBeFocused()
    await page.keyboard.press('Escape')
    await expect(field(page)).toBeHidden()
    await expect(pill).toBeFocused()

    await pill.press('Enter')
    await page.keyboard.type('de')
    await expect(page.getByRole('option', { name: /#defi/ })).toBeVisible()
    await page.keyboard.press('ArrowDown')
    await page.keyboard.press('Enter')
    await expect(page).toHaveURL(/\/en\/hub\/defi$/)
  })

  test('on a phone, Back closes the full screen and stays on the page (SR-05)', async ({
    page,
    isMobile,
  }) => {
    test.skip(!isMobile, 'The full screen is the phone’s')
    await page.goto('/en/hub/defi')
    await openSearch(page)
    await expect(page.getByRole('dialog', { name: 'Search' })).toBeVisible()
    await page.goBack()
    await expect(page.getByRole('dialog', { name: 'Search' })).toBeHidden()
    await expect(page).toHaveURL(/\/en\/hub\/defi$/)

    await openSearch(page)
    await page.getByRole('button', { name: 'Back' }).click()
    await expect(page.getByRole('dialog', { name: 'Search' })).toBeHidden()
    await expect(opener(page)).toBeFocused()
    await expect(page).toHaveURL(/\/en\/hub\/defi$/)
  })

  for (const [locale, path, heading, title, name] of [
    ['es', '/es/buscar?q=de', 'Resultados de «de»', '«de» — Búsqueda · Asinko', 'Buscar'],
    ['pt', '/pt/busca?q=de', 'Resultados para “de”', '“de” — Busca · Asinko', 'Buscar'],
  ] as const) {
    test(`speaks ${locale}, with its own URL (SR-17, SR-22, Q7)`, async ({ page }) => {
      await page.goto(path)
      await expect(page.getByRole('heading', { level: 1 })).toHaveText(heading)
      await expect(page).toHaveTitle(title)
      await openSearch(page, name)
      await field(page, name).fill('bt')
      await expect(page.getByRole('option', { name: /\$BTC/ })).toBeVisible()
    })
  }

  test("another locale's word redirects to this one's", async ({ page }) => {
    const response = await page.goto('/es/search?q=oro&type=posts')
    await expect(page).toHaveURL(/\/es\/buscar\?q=oro&type=posts$/)
    expect(response?.ok()).toBe(true)
  })

  test('the results are never cached for others, nor indexed (2026-12-09)', async ({
    request,
    isMobile,
  }) => {
    test.skip(isMobile, 'A header, the same on every device')
    // Groups carry the viewer's membership (P-060): a shared cache would show one person's
    // results to another.
    for (const tab of ['', '&type=groups']) {
      const response = await request.get(`/en/search?q=btc${tab}`)
      expect(response.ok()).toBe(true)
      const cache = response.headers()['cache-control'] ?? ''
      expect(cache).toContain('private')
      expect(cache).toContain('no-store')
      expect(await response.text()).toContain('<meta name="robots" content="noindex, follow"/>')
    }
  })

  test('an asset that does not exist says so (SR-19)', async ({ page }) => {
    await page.goto('/en/search?asset=NOPE')
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Results for $NOPE')
    await expect(page.getByText('There’s no asset $NOPE')).toBeVisible()
  })

  test('a long text without spaces never overflows at 360 px (SR-27)', async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 800 })
    await page.goto(`/en/search?q=${'x'.repeat(100)}`)
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(360)
  })

  test('says what was not found, in every section (SR-20)', async ({ page }) => {
    await page.goto('/en/search?q=zzzz')
    const main = page.getByRole('main')
    await expect(main.getByText('No assets match “zzzz”')).toBeVisible()
    await expect(main.getByText('No posts match “zzzz”')).toBeVisible()
  })

  test('is accessible and fits 360 px, the panel open too (SR-27)', async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 800 })
    await page.goto('/en/search?q=de')
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(360)
    await expectNoA11yViolations(page)

    await openSearch(page)
    await field(page).fill('de')
    await expect(page.getByRole('option', { name: /#defi/ })).toBeVisible()
    await expectNoA11yViolations(page)
  })

  test('the results are accessible in dark mode, on desktop (SR-27)', async ({
    page,
    isMobile,
  }) => {
    test.skip(isMobile, 'The right column is the desktop’s')
    await page.emulateMedia({ colorScheme: 'dark' })
    await page.goto('/en/search?q=de')
    await page.evaluate(() => document.documentElement.classList.add('dark'))
    await expect(
      page.getByRole('complementary').getByRole('heading', { name: 'Groups' }),
    ).toBeVisible()
    await expectNoA11yViolations(page)
  })
})

// specs/search-groups: groups as Reddit's communities, with their description (R-01 to R-03, R-09).
test.describe('groups in the search (specs/search-groups)', () => {
  test('the Groups tab shows each whole description, with Join apart (R-01, R-09)', async ({
    page,
  }) => {
    await page.goto('/en/search?q=m&type=groups')
    const main = page.getByRole('main')
    const memecoins = main.getByRole('link', {
      name: /^#memecoins DOGE, frogs and dogs with hats\. Enter at your own risk\. [\d,]+ members$/,
    })
    await expect(memecoins).toHaveAttribute('href', '/en/hub/memecoins')
    const description = main.getByText('DOGE, frogs and dogs with hats. Enter at your own risk.')
    await expect(description).toHaveCSS('-webkit-line-clamp', 'none')

    // Join is its own stop, right after the row's link.
    const join = main.getByRole('button', { name: /join #memecoins/i })
    await expect(join).toBeVisible()
    await memecoins.focus()
    await page.keyboard.press('Tab')
    await expect(join).toBeFocused()
  })

  test('All shows the groups, cut to two lines, and the column repeats them (R-02, R-03)', async ({
    page,
    isMobile,
  }) => {
    await page.goto('/en/search?q=m')
    const text = 'DOGE, frogs and dogs with hats. Enter at your own risk.'
    // In every size, as Reddit's (PO, 2026-12-12, Q3).
    const inAll = page.getByRole('main').getByText(text)
    await expect(inAll).toBeVisible()
    await expect(inAll).toHaveCSS('-webkit-line-clamp', '2')
    // From lg the right column repeats them, also cut.
    if (!isMobile) {
      const inColumn = page.getByRole('complementary').getByText(text)
      await expect(inColumn).toBeVisible()
      await expect(inColumn).toHaveCSS('-webkit-line-clamp', '2')
    }
  })

  test("a group's long name without spaces never overflows at 360 px", async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 800 })
    await page.goto('/en/search?q=m&type=groups')
    // The fixtures' names are short: a user's long one is written into the row instead.
    await page.evaluate(() => {
      const meta = [...document.querySelectorAll('main li span')].find(
        (each) => each.childElementCount === 0 && each.textContent?.includes('members'),
      )
      if (!meta) throw new Error('no meta line')
      meta.textContent = `9 members · ${'A'.repeat(120)}`
    })
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(360)
  })

  test('the Groups tab fits 360 px and is accessible, light and dark (R-09)', async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 800 })
    await page.goto('/en/search?q=m&type=groups')
    await expect(page.getByRole('link', { name: /^#macro / })).toBeVisible()
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(360)
    await expectNoA11yViolations(page)

    await page.emulateMedia({ colorScheme: 'dark' })
    await page.evaluate(() => document.documentElement.classList.add('dark'))
    await expectNoA11yViolations(page)
  })
})
