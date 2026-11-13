import { expect, test } from '@playwright/test'
import {
  acceptConsents,
  applicationPdf,
  applyForm,
  fillApplicant,
  submitUntilToast,
  trackApiPosts,
} from '../support/forms'

/**
 * Прямой режим форм — как на статическом стенде: браузер отправляет мультипарт в Laravel сам,
 * ручек Nitro нет. Мок-API отвечает CORS-заголовками, поэтому проверяем и саму отправку,
 * и то, что запрос ушёл в API, а не в `/api/forms/*`.
 */

test.describe('Прямой режим: отправка форм', () => {
  test('заявка на аренду уходит в API напрямую, без ручек Nitro', async ({ page }) => {
    const { own, direct } = trackApiPosts(page)

    await page.goto('/tenants')

    const form = applyForm(page)
    await expect(form).toBeVisible()

    await submitUntilToast(
      page,
      form,
      async () => {
        await fillApplicant(form, 'e2e-direct@test.ru')
        await form.locator('input[name="company"]').fill('ООО «Тест»')
        await form.locator('input[name="file"]').setInputFiles(applicationPdf)
        await acceptConsents(form)
      },
      'Заявка отправлена',
    )

    await expect.poll(() => direct.map((post) => post.path)).toContain('/api/v1/forms/lease')
    expect(direct.at(-1)?.contentType).toContain('multipart/form-data')

    /** Своих ручек у стенда нет: всё ушло прямо в API. */
    expect(own).toEqual([])
  })

  test('подписка в футере идёт прямо в API: JSON и CORS', async ({ page }) => {
    const { own, direct } = trackApiPosts(page)

    await page.goto('/contacts')

    const footer = page.locator('footer')

    await expect(async () => {
      await footer.locator('input[name="email"]').fill('subscriber-direct@test.ru')
      await footer.locator('input[type="checkbox"]').check()
      await footer.getByRole('button', { name: 'Подписаться' }).click()
      await expect(footer.getByRole('status')).toContainText('Готово', { timeout: 2_000 })
    }).toPass({ timeout: 20_000 })

    await expect.poll(() => direct.map((post) => post.path)).toContain('/api/v1/subscriptions')
    expect(direct.at(-1)?.contentType).toContain('application/json')
    expect(own).toEqual([])
  })
})
