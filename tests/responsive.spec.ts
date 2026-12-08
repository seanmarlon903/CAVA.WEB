import { expect, test } from '@playwright/test'

test.beforeEach(async ({ context }) => {
  await context.route('https://*.supabase.co/rest/v1/**', route => route.fulfill({ json: [] }))
  await context.route('https://*.supabase.co/auth/v1/settings', route => route.fulfill({ json: { external: { google: false } } }))
})

for (const [width, height] of [[320, 568], [360, 640], [390, 844], [430, 932], [667, 375], [844, 390], [820, 1180], [1440, 900]]) {
  test(`images and consistent detail frames at ${width}x${height}`, async ({ page }) => {
    await page.setViewportSize({ width, height })
    await page.goto('/')
    await page.evaluate(() => document.fonts.ready)
    await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
    if (width <= 700) {
      const hero = page.locator('.hero-photo')
      await expect(hero).toHaveCSS('background-size', 'contain')
      const box = await hero.boundingBox()
      expect(Math.abs(box!.width / box!.height - 75 / 56)).toBeLessThan(.01)
    }
    await page.getByRole('button', { name: 'Browse All Scents', exact: true }).click()
    const names = width === 390
      ? await page.locator('#catalog .product-card h3').allTextContents()
      : ['Santal 33', 'Green Tea', 'Peony & Blush Suede', 'Stronger With You', 'Eros']
    let firstHeight: number | undefined
    for (const name of names) {
      await page.locator('#catalog').getByRole('searchbox').fill(name)
      await page.getByRole('button', { name: 'View ' + name, exact: true }).click()
      const dialog = page.locator('.fragrance-dialog')
      await dialog.getByRole('button', { name: 'View fragrance', exact: true }).click()
      const specs = page.locator('.scent-detail-dialog')
      await expect(specs).toBeVisible()
      const dimensions = await specs.evaluate(el => ({ height: el.clientHeight, scrollHeight: el.scrollHeight, width: el.clientWidth, scrollWidth: el.scrollWidth }))
      expect(dimensions.scrollHeight).toBeLessThanOrEqual(dimensions.height + 1)
      expect(dimensions.scrollWidth).toBeLessThanOrEqual(dimensions.width + 1)
      const frame = (await specs.boundingBox())!
      const inquiry = (await page.getByRole('button', { name: 'Inquire about this scent' }).boundingBox())!
      expect(inquiry.y + inquiry.height).toBeLessThanOrEqual(frame.y + frame.height + 1)
      expect(frame.y).toBeGreaterThanOrEqual(0)
      expect(frame.y + frame.height).toBeLessThanOrEqual(height)
      if (firstHeight !== undefined) expect(Math.abs(firstHeight - frame.height)).toBeLessThan(1)
      firstHeight = frame.height
      await expect(dialog.locator('.scent-detail-photo > img')).toHaveCSS('object-fit', 'cover')
      if (name === 'Eros') await page.screenshot({ path: `artifacts/mobile-detail-${width}x${height}.png` })
      await dialog.getByRole('button', { name: 'Back', exact: true }).click()
      await dialog.getByRole('button', { name: 'Close fragrance details' }).click()
    }
    await page.getByRole('button', { name: 'Close catalog' }).click()
    if (width === 390 || width === 1440) await page.screenshot({ path: `artifacts/responsive-page-${width}.png`, fullPage: true })
  })
}
