import { effectScope } from 'vue'

/**
 * Главная: слайды в useState до setup layout — иначе SSR-шапка не знает theme баннера.
 *
 * Middleware исполняется в app-scope (`nuxtApp.runWithContext` в nuxt.js), поэтому реактивную
 * обвязку `useHome` держим в своём scope: без этого key-вотчер `useAsyncData` остаётся жить в
 * app-scope и накапливается на каждый клиентский переход на главную.
 */
export default defineNuxtRouteMiddleware(async () => {
  const nuxtApp = useNuxtApp()
  const scope = effectScope()

  try {
    await scope.run(async () => {
      // До первого await: computed и watch должны попасть в scope middleware, а не в app-scope.
      const home = ensureHomeDataLoaded()
      const { setHomeIntroSlides } = useHomeIntroBannerTheme()
      const { data } = await home

      setHomeIntroSlides(data.value.slides)
    })
  } finally {
    /**
     * На сервере снимаем сразу — клиентских вотчеров и `_off` там нет.
     * В браузере — только после setup страницы: при `_deps === 0` Nuxt снимает инстанс
     * `/api/home` (`_off` + purge), и setup сходит за данными вторым запросом.
     */
    if (import.meta.client) {
      nuxtApp.hooks.hookOnce('page:finish', () => scope.stop())
    } else {
      scope.stop()
    }
  }
})
