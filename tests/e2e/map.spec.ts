import { expect, test } from '@playwright/test'

/**
 * Схема ТРЦ: настоящие SVG-планы из макета, помещения генерируются скриптом
 * `scripts/scheme/build-units.mjs`. Количество помещений на этажах зафиксировано
 * в `app/data/schemeUnits.ts`, поэтому проверяем именно его.
 */
test.describe('Схема ТРЦ', () => {
  test('попап арендатора открывается и ведёт на страницу бренда', async ({ page }) => {
    await page.goto('/map')

    await expect(page.getByRole('heading', { level: 1, name: 'Схема' })).toBeVisible()
    await expect(page.locator('[data-unit]')).toHaveCount(30)

    const unit = page.locator('[data-unit][aria-label="CINNABON"]')
    const dialog = page.getByRole('dialog', { name: 'CINNABON' })

    // Клик до гидратации теряется — повторяем, пока попап не откроется.
    await expect(async () => {
      await unit.click()
      await expect(dialog).toBeVisible({ timeout: 1_000 })
    }).toPass({ timeout: 15_000 })

    await expect(dialog).toContainText('2 этаж')
    await expect(dialog).toContainText('Выпечка')
    await expect(dialog.getByRole('link')).toHaveAttribute('href', '/cafes/cinnabon')

    await page.keyboard.press('Escape')
    await expect(dialog).toHaveCount(0)
  })

  test('ссылка из каталога открывает нужный этаж и арендатора', async ({ page }) => {
    await page.goto('/map?tenant=befree')

    const dialog = page.getByRole('dialog', { name: 'BEFREE' })

    await expect(dialog).toBeVisible()
    await expect(page.getByRole('button', { name: '2', exact: true })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
  })

  test('этажи меняют набор помещений, парковка остаётся статичной', async ({ page }) => {
    await page.goto('/map')

    await expect(async () => {
      await page.getByRole('button', { name: '0', exact: true }).click()
      await expect(page.locator('[data-unit]')).toHaveCount(34, { timeout: 1_000 })
    }).toPass({ timeout: 15_000 })

    await page.getByRole('button', { name: 'Схема парковки' }).click()
    await expect(page.locator('[data-unit]')).toHaveCount(0)
  })
})
