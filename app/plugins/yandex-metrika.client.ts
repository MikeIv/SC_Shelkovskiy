/** Очередь вызовов Метрики: `tag.js` подменяет `window.ym` на сам счётчик. */
type MetrikaCall = (counterId: number, method: 'hit' | 'init', ...args: unknown[]) => void
type MetrikaQueue = MetrikaCall & { a?: unknown[][] }

declare global {
  interface Window {
    /** Создаётся плагином после согласия на cookie; до согласия — `undefined`. */
    ym?: MetrikaQueue
  }
}

/** Опции — как на прежнем сайте: данные остаются сопоставимы с историей счётчика. */
const METRIKA_OPTIONS = {
  clickmap: true,
  trackLinks: true,
  accurateTrackBounce: true,
  webvisor: true,
}

const METRIKA_TAG_URL = 'https://mc.yandex.ru/metrika/tag.js'

/**
 * Счётчик подключается только после согласия на cookie (`UiCookieConsent`): до него в
 * браузере нет ни `tag.js`, ни сторонних cookie Метрики, на которые ругается аудит
 * Lighthouse «Uses third-party cookies».
 *
 * `window.ym` читается в момент отправки, а не один раз при старте: пока `tag.js` грузится,
 * там очередь вызовов, после загрузки — счётчик. Ссылка, взятая заранее, после подмены
 * досылала бы просмотры в очередь, которую уже никто не разбирает.
 */
export default defineNuxtPlugin(() => {
  const counterId = Number(useRuntimeConfig().public.yandexMetrikaId)

  if (!Number.isInteger(counterId) || counterId <= 0) return

  const { accepted } = useCookieConsent()

  /** `init` отправляет и просмотр точки входа: отдельный `hit` для неё не нужен. */
  function loadCounter(): void {
    if (window.ym) return

    const queue: unknown[][] = []
    const queued: MetrikaQueue = (...args) => {
      queue.push(args)
    }
    queued.a = queue
    window.ym = queued

    const script = document.createElement('script')
    script.async = true
    script.src = METRIKA_TAG_URL
    document.head.append(script)

    window.ym(counterId, 'init', METRIKA_OPTIONS)
  }

  if (accepted.value) loadCounter()

  watch(accepted, (value) => {
    if (value) loadCounter()
  })

  useRouter().afterEach((to, from, failure) => {
    if (failure || !accepted.value) return

    /**
     * Клик по ссылке на текущую страницу: показа не было. Гидрационный повтор маршрута
     * сюда не доходит — при `init` точка входа уже посчитана.
     */
    if (to.fullPath === from.fullPath) return

    /** Заголовок страницы меняет `useHead` — отправляем после обновления head. */
    void nextTick(() => {
      window.ym?.(counterId, 'hit', to.fullPath, { referer: from.fullPath })
    })
  })
})
