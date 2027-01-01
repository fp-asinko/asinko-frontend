import { expect, test, type Page } from '@playwright/test'
import { collectConsoleErrors, expectNoA11yViolations } from './fixtures/axe'
import { chooseType } from './fixtures/feed-type'

// specs/home: the feed against the production build with API_MOCKS=true (deterministic data from
// src/mocks/fixtures: 23 posts and 3 polls, 20 per page). Runs on mobile and desktop.

// The posts and polls, and the glossary terms of the Home: 2 in the first page (specs/glossary).
const articles = (page: Page) => page.getByRole('article')
const card = (page: Page, text: string) => articles(page).filter({ hasText: text })

/**
 * Clicks a coming-soon button (aria-disabled, so Playwright needs force) after centering it: on a
 * phone the fixed bottom bar covers the lower edge, and a forced click there would hit the bar.
 */
async function pressComingSoon(button: ReturnType<Page['getByRole']>) {
  await button.evaluate((element) => element.scrollIntoView({ block: 'center' }))
  await button.click({ force: true })
}

test.describe('Home feed', () => {
  test('shows the first page with posts and polls (H-12, H-13)', async ({ page }) => {
    await page.goto('/en')
    await expect(articles(page)).toHaveCount(22)
    await expect(
      page.getByRole('heading', { name: 'Whales accumulated 48,000 $BTC in two weeks' }),
    ).toBeVisible()
    await expect(card(page, 'Where does $BTC close 2026?').getByText('Poll')).toBeVisible()
  })

  test('switches to Following with a shareable link (H-10)', async ({ page }) => {
    await page.goto('/en')
    await page.getByRole('link', { name: 'Following' }).click()
    await expect(page).toHaveURL(/\/en\?feed=following$/)
    await expect(page.getByRole('link', { name: 'Following' })).toHaveAttribute(
      'aria-current',
      'page',
    )
    await expect(articles(page).first()).toBeVisible()
  })

  test('the Polls type shows only polls (H-11, specs/feed-type-filter FT-06)', async ({ page }) => {
    await page.goto('/en')
    await chooseType(page, 'Polls')
    await expect(page).toHaveURL(/type=polls/)
    await expect(articles(page)).toHaveCount(3)
    for (const poll of await articles(page).all()) {
      await expect(poll.getByText('Poll', { exact: true })).toBeVisible()
    }
  })

  test("a $BTC mention goes to the asset's page, with its own feed (H-14, specs/community-pages CP-14)", async ({
    page,
  }) => {
    await page.goto('/en')
    const post = card(page, 'Whales accumulated 48,000 $BTC')
    await post.locator('p').getByRole('link', { name: '$BTC' }).first().click()
    await expect(page).toHaveURL(/\/en\/asset\/BTC$/)
    await expect(page.getByRole('heading', { level: 1, name: '$BTC' })).toBeVisible()
    for (const each of await articles(page).all()) {
      await expect(each.getByRole('link', { name: '$BTC' }).first()).toBeVisible()
    }
  })

  test('the Home still filters by community through the URL, and the chip removes it (CP-15)', async ({
    page,
  }) => {
    await page.goto('/en?community=BTC')
    await page.getByRole('link', { name: 'Remove the $BTC filter' }).click()
    await expect(page).toHaveURL(/\/en$/)
  })

  test('an unknown community shows the not-found page, out of search engines', async ({ page }) => {
    await page.goto('/en?community=nope')
    await expect(page.getByRole('heading', { name: 'Page not found' })).toBeVisible()
    // Status 200 because the Home streams (design § 5); noindex keeps it out of search engines.
    await expect(page.locator('meta[name="robots"][content*="noindex"]').first()).toBeAttached()
  })

  test('votes on a post at once and can remove the vote (H-15)', async ({ page }) => {
    await page.goto('/en')
    const post = card(page, 'The Fed cuts 25 bps')
    const up = post.getByRole('button', { name: 'Upvote' })

    await up.click()
    await expect(up).toHaveAttribute('aria-pressed', 'true')
    await expect(post.getByText('643 points, you upvoted')).toBeAttached()

    await up.click()
    await expect(up).toHaveAttribute('aria-pressed', 'false')
    await expect(post.getByText('642 points', { exact: true })).toBeAttached()
  })

  test('votes on a poll and reveals the hidden results (H-13, H-15)', async ({ page }) => {
    await page.goto('/en?filter=polls')
    const poll = card(page, 'How much of your portfolio is in DeFi?')
    await expect(poll.getByText('Vote to see the results')).toBeVisible()

    await poll.getByRole('button', { name: '1–10%' }).click()
    await expect(poll.getByRole('button', { name: /1–10%/ })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
    await expect(poll.getByText('Vote to see the results')).toBeHidden()
    await expect(poll.getByText(/^\d+%$/).first()).toBeVisible()
  })

  test('opens the first comments under a card (H-28)', async ({ page }) => {
    await page.goto('/en')
    const post = card(page, 'Whales accumulated 48,000 $BTC')
    const toggle = post.getByRole('button', { name: /6 comments/ })

    await toggle.click()
    await expect(toggle).toHaveAttribute('aria-expanded', 'true')
    await expect(post.getByRole('listitem').first()).toBeVisible()
    await expect(post.getByRole('link', { name: 'See all comments' })).toHaveAttribute(
      'href',
      /^\/en\/post\/[0-9a-f-]+\/whales-accumulated-48-000-btc-in-two-weeks$/,
    )
  })

  test('a poll shows how many comments it has and opens them (P-006)', async ({ page }) => {
    await page.goto('/en?filter=polls')
    const poll = card(page, 'Where does $BTC close 2026?')
    await poll.getByRole('button', { name: '1 comment' }).click()
    await expect(poll.getByText('150k is conservative.')).toBeVisible()
  })

  test('loads the next page when scrolling, until the end (H-16)', async ({ page }) => {
    await page.goto('/en')
    await expect(articles(page)).toHaveCount(22)
    await page.getByRole('button', { name: 'Load more' }).scrollIntoViewIfNeeded()
    // 31 posts, polls and thoughts (one by a deleted account, specs/backend-answer-1230), 9 theses
    // (the seeded ones of two months before the fixtures' date, one of each state) and 4 glossary
    // terms, in two pages (specs/glossary, specs/thesis-detail).
    await expect(articles(page)).toHaveCount(44)
    await expect(page.getByRole('button', { name: 'Load more' })).toBeHidden()
  })

  test('keeps the reader where they were while the next page arrives (H-16)', async ({ page }) => {
    // Bug (2026-11-10): the new page suspended outside its transition, the feed fell back to its
    // skeleton for an instant and the page jumped to the top. Watch every scroll for that drop.
    await page.addInitScript(() => {
      const w = window as Window & { lowest?: number }
      w.lowest = Infinity
      addEventListener('scroll', () => {
        if (scrollY > 0) w.lowest = Math.min(w.lowest ?? Infinity, scrollY)
      })
    })
    await page.goto('/en')
    await expect(articles(page)).toHaveCount(22)
    await page.getByRole('button', { name: 'Load more' }).scrollIntoViewIfNeeded()
    const before = await page.evaluate(() => {
      ;(window as Window & { lowest?: number }).lowest = Infinity
      return scrollY
    })
    await expect(articles(page)).toHaveCount(44)
    expect(before).toBeGreaterThan(1000)
    const lowest = await page.evaluate(() => (window as Window & { lowest?: number }).lowest ?? 0)
    expect(lowest).toBeGreaterThanOrEqual(before - 200)
  })

  test('features of later phases say "Coming soon" (H-26)', async ({ page }) => {
    await page.goto('/en')
    // The composer box's Duel (Thesis, Link and Image go to the page to create a post).
    const duel = page.getByRole('button', { name: 'Duel' })
    await expect(duel).toHaveAttribute('aria-disabled', 'true')
    await pressComingSoon(duel)
    await expect(page.getByRole('status').filter({ hasText: 'Coming soon' })).toBeVisible()
  })

  test('"Coming soon" bubbles stay on screen at 360px, at the edges too (H-26)', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 360, height: 800 })
    await page.goto('/en')
    const inside = async (trigger: ReturnType<Page['getByRole']>) => {
      await pressComingSoon(trigger)
      // Its own bubble, next to it: the one before may still be fading.
      const bubble = trigger
        .locator('xpath=..')
        .getByRole('status')
        .filter({ hasText: 'Coming soon' })
      await expect(bubble).toBeVisible()
      const box = (await bubble.boundingBox())!
      expect(box.x).toBeGreaterThanOrEqual(0)
      expect(box.x + box.width).toBeLessThanOrEqual(360)
      expect(box.y + box.height).toBeLessThanOrEqual(800)
    }
    // Near the right edge: the feed's Live tab, the last one, and the composer's last formats. The
    // bars have none left: search works (specs/search), and the bell and the profile are real.
    const main = page.getByRole('main')
    const tabs = main.getByRole('navigation', { name: 'Feed' })
    await inside(tabs.getByRole('button', { name: 'Live' }))
    await inside(main.getByRole('button', { name: 'Duel' }))
    await inside(main.getByRole('button', { name: 'Live' }).first())
  })

  test('a focused control is not hidden under the bottom bar (WCAG 2.4.11)', async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 800 })
    await page.goto('/en')
    // The first card's Share button starts under the fixed bottom bar at this size.
    const share = articles(page).first().getByRole('button', { name: 'Share' })
    await share.focus()
    const bar = (await page.getByRole('navigation', { name: 'Main navigation' }).boundingBox())!
    const box = (await share.boundingBox())!
    expect(box.y + box.height).toBeLessThanOrEqual(bar.y)
  })

  test('long words from users wrap instead of overflowing at 360px', async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 800 })
    await page.goto('/en?community=latam')
    await expect(card(page, 'very-long-path-without-spaces')).toBeVisible()
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    )
    expect(overflow).toBe(0)
  })
})

test.describe('Home health', () => {
  test('passes the accessibility check with the feed, a filter and open comments (H-23)', async ({
    page,
  }) => {
    await page.goto('/en')
    await expectNoA11yViolations(page)

    await card(page, 'Whales accumulated 48,000 $BTC')
      .getByRole('button', { name: /6 comments/ })
      .click()
    await expect(page.getByRole('link', { name: 'See all comments' })).toBeVisible()
    await expectNoA11yViolations(page)

    await page.goto('/en?filter=polls')
    await expectNoA11yViolations(page)
  })

  test('has no console errors while voting, commenting and loading more', async ({ page }) => {
    const errors = collectConsoleErrors(page)
    await page.goto('/es')
    await card(page, 'The Fed cuts 25 bps').getByRole('button', { name: 'Votar a favor' }).click()
    await card(page, 'Whales accumulated 48,000 $BTC')
      .getByRole('button', { name: /6 comentarios/ })
      .click()
    await expect(page.getByRole('link', { name: 'Ver todos los comentarios' })).toBeVisible()
    await page.getByRole('button', { name: 'Cargar más' }).scrollIntoViewIfNeeded()
    // 31 posts, polls and thoughts (one by a deleted account, specs/backend-answer-1230), 9 theses
    // (the seeded ones of two months before the fixtures' date, one of each state) and 4 glossary
    // terms, in two pages (specs/glossary, specs/thesis-detail).
    await expect(articles(page)).toHaveCount(44)
    expect(errors).toEqual([])
  })
})
