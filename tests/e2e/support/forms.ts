import { expect } from '@playwright/test'
import type { Locator, Page } from '@playwright/test'

/**
 * Общее для e2e-сценариев форм: вложение, заполнение заявки и повтор действий до гидратации.
 * В dev модули компилируются по требованию, поэтому клики и ввод до гидратации теряются
 * молча — действия повторяются через `toPass`.
 */

/** Вложение, которое проходит правила API: pdf в пределах 10 МБ. */
export const applicationPdf = {
  name: 'заявка.pdf',
  mimeType: 'application/pdf',
  buffer: Buffer.from('%PDF-1.4 e2e'),
}

/** Вложение вне списка форматов API: не прикрепляется, форма показывает правило. */
export const rejectedFile = {
  name: 'смета.xls',
  mimeType: 'application/vnd.ms-excel',
  buffer: Buffer.from('xls'),
}

/** Заявка на аренду и рекламу — одна форма; узнаём её по полю ФИО. */
export function applyForm(page: Page): Locator {
  return page.locator('form').filter({ has: page.locator('input[name="fullName"]') })
}

/** Контакты заявителя, которые API требует в обеих заявках. */
export async function fillApplicant(form: Locator, email: string): Promise<void> {
  await form.locator('input[name="fullName"]').fill('Иванов Иван')
  await form.locator('input[name="position"]').fill('Директор')
  await form.locator('input[name="phone"]').fill('9996778888')
  await form.locator('input[name="email"]').fill(email)
}

/** Обязательные согласия формы: согласие на обработку и ознакомление с политиками. */
export async function acceptConsents(form: Locator): Promise<void> {
  await form.getByLabel(/Я даю согласие/).check()
  await form.getByLabel(/Я ознакомлен/).check()
}

/** Повторяет заполнение и отправку, пока не появится тост с заголовком `title`. */
export async function submitUntilToast(
  page: Page,
  form: Locator,
  fill: () => Promise<void>,
  title: string,
): Promise<void> {
  const toast = page.getByRole('status').filter({ hasText: title })

  await expect(async () => {
    await fill()
    await form.getByRole('button', { name: 'Отправить' }).click()
    await expect(toast).toBeVisible({ timeout: 2_000 })
  }).toPass({ timeout: 20_000 })
}

export type CapturedPost = { path: string; contentType: string }

/**
 * POST-запросы после загрузки страницы: `own` — свои ручки Nitro (`/api/...`),
 * `direct` — вызовы Laravel напрямую (`/api/v1/...`, прямой режим).
 */
export function trackApiPosts(page: Page): { own: CapturedPost[]; direct: CapturedPost[] } {
  const own: CapturedPost[] = []
  const direct: CapturedPost[] = []

  page.on('request', (request) => {
    if (request.method() !== 'POST') return

    const { pathname } = new URL(request.url())
    const post = { path: pathname, contentType: request.headers()['content-type'] ?? '' }

    if (pathname.startsWith('/api/v1/')) direct.push(post)
    else if (pathname.startsWith('/api/')) own.push(post)
  })

  return { own, direct }
}
