import { defineComponent, h } from 'vue'
import { describe, expect, it } from 'vitest'
import { mountSuspended, registerEndpoint } from '@nuxt/test-utils/runtime'

/**
 * Файл отдельный: счётчик запросов должен быть чистым — `useState` и кэш `/api/home` общие на файл.
 * Проверяем, что scope middleware, снятый после `page:finish`, не заставляет страницу ходить
 * за теми же данными вторым запросом.
 */
let calls = 0

registerEndpoint('/api/home', () => {
  calls++

  return {
    data: {
      slides: [
        {
          id: '901',
          title: 'Баннер',
          imageSrc: '/images/home/intro-1.png',
          imageAlt: 'Баннер',
          theme: 'light',
        },
      ],
      feed: [],
      brands: [],
      categories: [],
      gallery: [],
      promoCards: [],
      videoUrl: null,
    },
  }
})

describe('главная — один ответ /api/home на middleware и setup страницы', () => {
  it('setup и повторный заход не делают новых запросов после снятия scope', async () => {
    const Probe = defineComponent({
      name: 'HomeIntroBannerRequestsProbe',
      async setup() {
        const router = useRouter()
        const nuxtApp = useNuxtApp()

        // Стартовая навигация тестового приложения уже заполнила кэш `/api/home`.
        await router.replace('/about')
        const baseline = calls
        expect(baseline).toBeGreaterThan(0)

        // Переход на главную — запускает middleware страницы.
        await router.replace('/')
        const afterNav = calls

        // Как setup `index.vue`: страница дожидается тех же данных.
        await ensureHomeDataLoaded()
        const afterPage = calls

        // Страница смонтирована — middleware гасит свой scope.
        await nuxtApp.callHook('page:finish')

        // Следующий заход должен взять данные из кэша.
        await ensureHomeDataLoaded()
        const afterSecond = calls

        return () =>
          h('div', {
            'data-baseline': String(baseline),
            'data-after-nav': String(afterNav),
            'data-after-page': String(afterPage),
            'data-after-second': String(afterSecond),
          })
      },
    })

    const wrapper = await mountSuspended(Probe)
    const counts = {
      baseline: Number(wrapper.attributes('data-baseline')),
      afterNav: Number(wrapper.attributes('data-after-nav')),
      afterPage: Number(wrapper.attributes('data-after-page')),
      afterSecond: Number(wrapper.attributes('data-after-second')),
    }

    expect(counts.afterNav).toBe(counts.baseline)
    expect(counts.afterPage).toBe(counts.baseline)
    expect(counts.afterSecond).toBe(counts.baseline)
  })
})
