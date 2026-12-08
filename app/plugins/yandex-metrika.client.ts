/** Метрика в браузере: очередь вызовов до загрузки `tag.js`, затем — сам счётчик. */
type MetrikaCall = (counterId: number, method: 'hit' | 'init', ...args: unknown[]) => void

declare global {
  interface Window {
    /** Создаётся кодом вставки в `head` (`nuxt.config`); без номера счётчика — `undefined`. */
    ym?: MetrikaCall
  }
}

/**
 * Просмотры внутренних переходов: `init` из кода вставки считает только точку входа,
 * поэтому переходы по приложению без этого плагина в отчёте «Страницы» не видны.
 *
 * `window.ym` читается в момент отправки, а не один раз при старте: пока `tag.js` грузится,
 * там очередь вызовов, после загрузки — счётчик. Ссылка, взятая заранее, после подмены
 * досылала бы просмотры в очередь, которую уже никто не разбирает.
 */
export default defineNuxtPlugin(() => {
  const counterId = Number(useRuntimeConfig().public.yandexMetrikaId)

  if (!Number.isInteger(counterId) || counterId <= 0) return

  useRouter().afterEach((to, from, failure) => {
    if (failure) return

    /**
     * Гидрация: Nuxt повторяет текущий маршрут, и `to` совпадает с `from`. Этот просмотр уже
     * отправил `init` из кода вставки — без проверки страница входа считается дважды.
     * Тот же случай — клик по ссылке на текущую страницу: показа не было.
     */
    if (to.fullPath === from.fullPath) return

    /** Заголовок страницы меняет `useHead` — отправляем после обновления head. */
    void nextTick(() => {
      window.ym?.(counterId, 'hit', to.fullPath, { referer: from.fullPath })
    })
  })
})
