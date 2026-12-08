import { expect, test } from '@playwright/test'
import { mockGoogleSettings } from './auth-helpers'

test.beforeEach(async ({ context }) => {
  await mockGoogleSettings(context)
  await context.route('https://*.supabase.co/rest/v1/**', route => route.fulfill({ json: [] }))
})

for (const width of [320, 360, 375, 390, 430, 667, 1440]) {
  test(`compact collection and catalog at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: width === 667 ? 375 : 900 })
    await page.goto('/#collection')
    const columns = width < 360 ? 2 : width <= 700 ? 3 : 4
    const collection = page.locator('.category-track')
    if (width <= 700) {
      await expect(collection).toHaveCSS('display', 'grid')
      expect(await collection.evaluate(el => getComputedStyle(el).gridTemplateColumns.split(' ').length)).toBe(columns)
      await expect(page.getByRole('button', { name: 'Next collection' })).toBeHidden()
    }
    await page.getByRole('button', { name: 'Browse All Scents', exact: true }).click()
    const catalog = page.locator('#catalog')
    const grid = catalog.locator('.catalog-grid')
    expect(await grid.evaluate(el => getComputedStyle(el).gridTemplateColumns.split(' ').length)).toBe(columns)
    await expect(grid.locator('.product-card')).toHaveCount(30)
    const dimensions = await grid.locator('.product-card').evaluateAll(cards => cards.map(card => {
      const image = card.querySelector('.perfume-image')!.getBoundingClientRect()
      return { height: card.getBoundingClientRect().height, ratio: image.width / image.height, overflow: card.scrollWidth > card.clientWidth + 1 }
    }))
    expect(dimensions.every(card => !card.overflow && Math.abs(card.ratio - .8) < .01)).toBe(true)
    if (width <= 700) expect(Math.max(...dimensions.map(card => card.height)) - Math.min(...dimensions.map(card => card.height))).toBeLessThan(1)
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
    expect(await catalog.evaluate(el => el.scrollWidth <= el.clientWidth + 1)).toBe(true)
    const save = catalog.getByRole('button', { name: 'Save Santal 33', exact: true })
    await save.click()
    await expect(save).toHaveAttribute('aria-pressed', 'true')
    await catalog.getByRole('button', { name: 'His 16', exact: true }).click()
    await expect(grid.locator('.product-card')).toHaveCount(16)
    await catalog.getByRole('button', { name: 'Her 14', exact: true }).click()
    await expect(grid.locator('.product-card')).toHaveCount(14)
    await catalog.getByRole('searchbox', { name: 'Search fragrances' }).fill('Peony & Blush Suede')
    await expect(grid.locator('.product-card')).toHaveCount(1)
    expect(await grid.evaluate(el => getComputedStyle(el).gridTemplateColumns.split(' ').length)).toBe(columns)
    await catalog.getByRole('button', { name: 'View Peony & Blush Suede', exact: true }).click()
    await expect(page.getByRole('dialog', { name: 'Peony & Blush Suede', exact: true })).toBeVisible()
  })
}
