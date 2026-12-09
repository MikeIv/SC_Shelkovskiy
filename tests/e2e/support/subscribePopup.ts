import type { Page } from '@playwright/test'

/** Та же метка, что пишет `useSubscribePopup`: попап закрывали в этой сессии. */
const SUBSCRIBE_POPUP_CLOSED_KEY = 'subscribe-popup-closed'

/**
 * Глушит автооткрытие попапа подписки на `/news`: через 5 секунд он перекрывает ленту
 * и забирает клики сценария. Вызывать до `page.goto`.
 */
export async function suppressSubscribePopup(page: Page): Promise<void> {
  await page.addInitScript((key: string) => {
    sessionStorage.setItem(key, '1')
  }, SUBSCRIBE_POPUP_CLOSED_KEY)
}
