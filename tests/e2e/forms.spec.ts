import { expect, test } from '@playwright/test'
import {
  acceptConsents,
  applicationPdf,
  applyForm,
  fillApplicant,
  rejectedFile,
  submitUntilToast,
  trackApiPosts,
} from './support/forms'

/**
 * Формы: браузер → ручки Nitro → API. Вложение уходит мультипартом, ошибки полей приходят
 * от API (мок отвечает как Laravel), успех показывается тостом.
 */

test.describe('Заявки на /tenants', () => {
  test('заявка на аренду уходит мультипартом с файлом и сбрасывает форму', async ({ page }) => {
    const { own: posts } = trackApiPosts(page)

    await page.goto('/tenants')

    const form = applyForm(page)
    await expect(form).toBeVisible()

    await submitUntilToast(
      page,
      form,
      async () => {
        await fillApplicant(form, 'e2e@test.ru')
        await form.locator('input[name="company"]').fill('ООО «Тест»')
        await form.locator('input[name="file"]').setInputFiles(applicationPdf)
        await acceptConsents(form)
      },
      'Заявка отправлена',
    )

    await expect.poll(() => posts.length).toBeGreaterThan(0)
    for (const post of posts) {
      expect(post.path).toBe('/api/forms/lease')
      expect(post.contentType).toContain('multipart/form-data')
    }

    /** Успех сбрасывает форму: следующая заявка начинается с пустых полей. */
    await expect(form.locator('input[name="fullName"]')).toHaveValue('')
    await expect(form.getByText(applicationPdf.name)).toHaveCount(0)
  })

  test('вкладка «Реклама» шлёт свою ручку', async ({ page }) => {
    const { own: posts } = trackApiPosts(page)

    await page.goto('/tenants')

    /**
     * Клик до гидратации теряется молча — ждём, пока вкладка действительно переключится:
     * поле рекламной заявки появляется только в ней.
     */
    await expect(async () => {
      await page.getByRole('button', { name: 'Реклама', exact: true }).click()
      await expect(page.locator('[name="adsMessage"]')).toBeVisible({ timeout: 1_000 })
    }).toPass({ timeout: 25_000 })

    const form = applyForm(page)
    await expect(form).toBeVisible()

    await submitUntilToast(
      page,
      form,
      async () => {
        await fillApplicant(form, 'e2e@test.ru')
        await form.locator('[name="adsMessage"]').fill('Размещение на экранах в атриуме')
        await acceptConsents(form)
      },
      'Заявка отправлена',
    )

    await expect.poll(() => posts.length).toBeGreaterThan(0)
    for (const post of posts) {
      expect(post.path).toBe('/api/forms/ads')
      expect(post.contentType).toContain('multipart/form-data')
    }
  })

  test('ошибка API ложится под поле, а не только в тост', async ({ page }) => {
    await page.goto('/tenants')

    const form = applyForm(page)
    await expect(form).toBeVisible()

    await submitUntilToast(
      page,
      form,
      async () => {
        await fillApplicant(form, 'blocked@example.com')
        await form.locator('input[name="company"]').fill('ООО «Тест»')
        await acceptConsents(form)
      },
      'Ошибка в полях',
    )

    await expect(form.getByText('Адрес электронной почты отклонён мок-API')).toBeVisible()
  })
})

test.describe('Форма обратной связи', () => {
  test('вложение проверяется до отправки, заявка уходит с файлом', async ({ page }) => {
    await page.goto('/contacts')

    const trigger = page.getByRole('button', { name: 'Написать нам' })
    const dialog = page.getByRole('dialog')

    await expect(async () => {
      if (!(await dialog.isVisible())) await trigger.click()
      await expect(dialog).toBeVisible({ timeout: 1_000 })
    }).toPass({ timeout: 15_000 })

    /** Неверный файл не прикрепляется: форма показывает правило API и не отправляет его. */
    await expect(async () => {
      await dialog.locator('input[name="file"]').setInputFiles(rejectedFile)
      await expect(
        dialog.getByText('Недопустимый формат: pdf, doc, docx, ppt, pptx, jpg, jpeg, png'),
      ).toBeVisible({ timeout: 1_000 })
    }).toPass({ timeout: 15_000 })

    const toast = page.getByRole('status').filter({ hasText: 'Заявка отправлена' })

    await expect(async () => {
      const topic = dialog.getByRole('combobox', { name: 'Тема обращения' })
      const option = dialog.getByRole('option', { name: 'Общий вопрос' })
      if (!(await option.isVisible())) await topic.click()
      await option.click()

      await dialog.locator('input[name="fullName"]').fill('Иванов Иван')
      await dialog.locator('input[name="phone"]').fill('9996778888')
      await dialog.locator('input[name="email"]').fill('e2e@test.ru')
      await dialog.locator('[name="message"]').fill('Проверка формы')
      await dialog.locator('input[name="file"]').setInputFiles(applicationPdf)
      await dialog.getByLabel(/Я даю согласие/).check()
      await dialog.getByLabel(/Я ознакомлен/).check()
      await dialog.getByRole('button', { name: 'Отправить' }).click()

      await expect(toast).toBeVisible({ timeout: 2_000 })
    }).toPass({ timeout: 25_000 })

    await expect(dialog).toBeHidden()
  })
})

test.describe('Подписка в футере', () => {
  test('адрес уходит в API, ответ показывается в статусе формы', async ({ page }) => {
    await page.goto('/contacts')

    const footer = page.locator('footer')

    await expect(async () => {
      await footer.locator('input[name="email"]').fill('subscriber@test.ru')
      await footer.locator('input[type="checkbox"]').check()
      await footer.getByRole('button', { name: 'Подписаться' }).click()
      await expect(footer.getByRole('status')).toContainText('Готово', { timeout: 2_000 })
    }).toPass({ timeout: 20_000 })
  })
})
