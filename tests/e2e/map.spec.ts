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
    await expect(dialog.getByRole('link')).toHaveAttribute('href', '/cafes/cinnabon')

    await page.keyboard.press('Escape')
    await expect(dialog).toHaveCount(0)
  })

  test('выбор арендатора приближает схему, кнопки уменьшают её до 50%', async ({ page }) => {
    await page.goto('/map')

    const unit = page.locator('[data-unit][aria-label="CINNABON"]')
    const dialog = page.getByRole('dialog', { name: 'CINNABON' })
    const region = page.locator('[role="region"][aria-label^="Схема этажа"]')
    const zoomOut = page.getByRole('button', { name: 'Уменьшить масштаб' })
    const zoomIn = page.getByRole('button', { name: 'Увеличить масштаб' })
    const zoomStatus = page.locator('p[role="status"]', { hasText: 'Масштаб' })

    // Клик до гидратации теряется — повторяем, пока попап не откроется.
    await expect(async () => {
      await unit.click()
      await expect(dialog).toBeVisible({ timeout: 1_000 })
    }).toPass({ timeout: 15_000 })

    await expect(region).toHaveAttribute('data-zoomed', 'true')
    await expect(zoomOut).toBeEnabled()
    await expect(page.locator('[data-scheme-zoom]')).not.toContainText('%')

    for (let step = 0; step < 8 && (await zoomOut.isEnabled()); step += 1) {
      await zoomOut.click()
    }

    await expect(region).not.toHaveAttribute('data-zoomed')
    await expect(zoomOut).toBeDisabled()
    await expect(zoomStatus).toHaveText('Масштаб 50%')

    // С 50% первый шаг «+» возвращает этаж целиком, а приближает только второй.
    await zoomIn.click()
    await zoomIn.click()
    await expect(region).toHaveAttribute('data-zoomed', 'true')
  })

  test('поиск со вкладки парковки находит арендатора и открывает его этаж', async ({ page }) => {
    await page.goto('/map')

    // Клик до гидратации теряется — повторяем, пока не переключится режим.
    await expect(async () => {
      await page.getByRole('button', { name: 'Схема парковки' }).click()
      await expect(page.getByRole('button', { name: '-4', exact: true })).toBeVisible({
        timeout: 1_000,
      })
    }).toPass({ timeout: 15_000 })

    await page.getByRole('combobox').fill('BEFREE')
    await page.getByRole('option', { name: 'BEFREE' }).click()

    const dialog = page.getByRole('dialog', { name: 'BEFREE' })

    await expect(dialog).toBeVisible()
    await expect(dialog).toContainText('2 этаж')
    await expect(page.getByRole('button', { name: '2', exact: true })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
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

  test('6 этаж: локация World Class открывает попап и ведёт на арендатора', async ({ page }) => {
    await page.goto('/map')

    // Клик до гидратации теряется — повторяем, пока не переключится этаж.
    await expect(async () => {
      await page.getByRole('button', { name: '6', exact: true }).click()
      await expect(page.locator('[data-unit]')).toHaveCount(1, { timeout: 1_000 })
    }).toPass({ timeout: 15_000 })

    const dialog = page.getByRole('dialog', { name: 'WORLD CLASS' })

    await expect(async () => {
      await page.locator('[data-unit]').first().click()
      await expect(dialog).toBeVisible({ timeout: 1_000 })
    }).toPass({ timeout: 15_000 })

    await expect(dialog).toContainText('6 этаж')
    await expect(dialog.getByRole('link')).toHaveAttribute('href', '/entertainment/world-class')
  })

  test('ссылка ?tenant= открывает 6 этаж с попапом World Class', async ({ page }) => {
    await page.goto('/map?tenant=world-class')

    const dialog = page.getByRole('dialog', { name: 'WORLD CLASS' })

    await expect(dialog).toBeVisible()
    await expect(dialog.getByRole('link')).toHaveAttribute('href', '/entertainment/world-class')
    await expect(page.getByRole('button', { name: '6', exact: true })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
  })

  test('этажи меняют набор помещений, нижний уровень парковки без помещений', async ({ page }) => {
    await page.goto('/map')

    await expect(async () => {
      await page.getByRole('button', { name: '0', exact: true }).click()
      await expect(page.locator('[data-unit]')).toHaveCount(34, { timeout: 1_000 })
    }).toPass({ timeout: 15_000 })

    await page.getByRole('button', { name: 'Схема парковки' }).click()
    await expect(page.locator('[data-unit]')).toHaveCount(0)
  })

  test('зона услуг на паркинге открывает свой попап', async ({ page }) => {
    await page.goto('/map')

    // Клик до гидратации теряется — повторяем, пока не переключится режим.
    await expect(async () => {
      await page.getByRole('button', { name: 'Схема парковки' }).click()
      await expect(page.getByRole('button', { name: '-2', exact: true })).toBeVisible({
        timeout: 1_000,
      })
    }).toPass({ timeout: 15_000 })

    await expect(async () => {
      await page.getByRole('button', { name: '-2', exact: true }).click()
      await expect(page.locator('[data-unit]')).toHaveCount(1, { timeout: 1_000 })
    }).toPass({ timeout: 15_000 })

    const dialog = page.getByRole('dialog', { name: '13 DETAILING & CAR WASH' })

    await expect(async () => {
      await page.locator('[data-unit]').first().click()
      await expect(dialog).toBeVisible({ timeout: 1_000 })
    }).toPass({ timeout: 15_000 })

    await expect(dialog).toContainText('-2 этаж')

    await page.getByRole('button', { name: 'Схема ТРЦ' }).click()
    await expect(page.getByRole('button', { name: '2', exact: true })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
    await expect(dialog).toHaveCount(0)
  })

  test('ссылка ?tenant= на зону паркинга открывает режим и этаж', async ({ page }) => {
    await page.goto('/map?tenant=f-2-1')

    const dialog = page.getByRole('dialog', { name: '13 DETAILING & CAR WASH' })

    await expect(dialog).toBeVisible()
    await expect(dialog).toContainText('-2 этаж')
    await expect(page.getByRole('button', { name: '-2', exact: true })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
  })
})
