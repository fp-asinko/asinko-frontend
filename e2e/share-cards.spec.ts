import { expect, test, type APIRequestContext, type Page } from '@playwright/test'

// specs/share-cards against the production build with API_MOCKS=true: what another app reads from
// a profile, a group and an asset (their <head> and the image it names), and Reddit in the share
// window. What other apps read does not depend on the device: desktop only, but the window.

const meta = (page: Page, key: string) =>
  page.locator(`meta[property="${key}"], meta[name="${key}"]`).first().getAttribute('content')

/** The image behind a tag: a 1200×630 PNG (its size read from the PNG header), kept an hour. */
async function expectImage(request: APIRequestContext, url: string) {
  const response = await request.get(new URL(url, 'http://localhost').pathname)
  expect(response.status(), url).toBe(200)
  expect(response.headers()['content-type']).toBe('image/png')
  const png = await response.body()
  expect([png.readUInt32BE(16), png.readUInt32BE(20)]).toEqual([1200, 630])
  return response
}

test.describe('Share cards', () => {
  test.skip(({ isMobile }) => isMobile, 'What other apps read does not depend on the device')

  test('a profile names its own card, with its track record in the text (SC-02, SC-14, SC-15)', async ({
    page,
    request,
  }) => {
    await page.goto('/en/user/maria')
    const image = await meta(page, 'og:image')
    expect(image).toContain('/en/user/maria/opengraph-image/card')
    expect(await meta(page, 'og:image:alt')).toBe('María Ruiz · @maria')
    expect(await meta(page, 'og:description')).toMatch(/^\d+% accuracy · .+ theses resolved · /)
    expect(await meta(page, 'twitter:image')).toBe(image)
    await expectImage(request, image!)
  })

  test('a group and an asset name their own cards, in the page’s language (SC-17, SC-18)', async ({
    page,
    request,
  }) => {
    await page.goto('/es/hub/macro')
    expect(await meta(page, 'og:image')).toContain('/es/hub/macro/opengraph-image/card')
    expect(await meta(page, 'og:description')).toMatch(/ miembros$/)
    await expectImage(request, (await meta(page, 'og:image'))!)

    await page.goto('/pt/asset/BTC')
    expect(await meta(page, 'og:image')).toContain('/pt/asset/BTC/opengraph-image/card')
    expect(await meta(page, 'og:image:alt')).toContain('$BTC')
    await expectImage(request, (await meta(page, 'og:image'))!)
  })

  test("a private profile, or one that does not exist, gets the brand's image (SC-03, SC-16)", async ({
    page,
    request,
  }) => {
    await expectImage(request, '/en/user/capitalprudente/opengraph-image/card')
    await expectImage(request, '/en/user/nobody-at-all/opengraph-image/card')
    await expectImage(request, '/en/hub/no-such-group/opengraph-image/card')
    await expectImage(request, '/en/asset/NOPE/opengraph-image/card')
    // Its page says nothing of it either: the brand's image.
    await page.goto('/en/user/capitalprudente')
    const image = await meta(page, 'og:image')
    if (image) expect(image).not.toContain('/user/capitalprudente/opengraph-image')
  })

  test('the cards are kept an hour by the apps and the CDN (§ 6)', async ({ request }) => {
    const response = await expectImage(request, '/en/hub/macro/opengraph-image/card')
    expect(response.headers()['cache-control']).toContain('s-maxage=3600')
  })

  test('only Discord’s bot gets the brand’s color, for its card’s edge (SC-07)', async ({
    browser,
    page,
  }) => {
    await page.goto('/en/hub/macro')
    await expect(page.locator('meta[name="theme-color"]')).toHaveCount(0)
    const discord = await browser.newContext({
      userAgent: 'Mozilla/5.0 (compatible; Discordbot/2.0; +https://discordapp.com)',
    })
    const bot = await discord.newPage()
    await bot.goto('/en/hub/macro')
    await expect(bot.locator('meta[name="theme-color"]')).toHaveAttribute('content', '#155de9')
    await discord.close()
  })
})

test('the share window offers Reddit after X, with the link and the title (SC-19)', async ({
  page,
  baseURL,
}) => {
  await page.goto('/en/hub/macro')
  await page.getByRole('button', { name: 'Share group' }).click()
  const dialog = page.getByRole('dialog')
  await expect(dialog).toBeVisible()
  const links = dialog.getByRole('link')
  await expect(links.nth(0)).toHaveAccessibleName('X (opens in a new tab)')
  await expect(links.nth(1)).toHaveAccessibleName('Reddit (opens in a new tab)')
  await expect(links.nth(1)).toHaveAttribute(
    'href',
    `https://www.reddit.com/submit?url=${encodeURIComponent(`${baseURL}/en/hub/macro`)}&title=${encodeURIComponent('#macro')}`,
  )
  // Its preview is the group's own card (SC-17).
  await expect
    .poll(() =>
      dialog
        .locator('img')
        .first()
        .evaluate((img: HTMLImageElement) => img.naturalWidth),
    )
    .toBe(1200)
})
