import { defineComponent, h } from 'vue'
import { describe, expect, it } from 'vitest'
import { mountSuspended, registerEndpoint } from '@nuxt/test-utils/runtime'
import DefaultLayout from '~/layouts/default.vue'

/**
 * Файл изолирован намеренно: `useState` и кэш `/api/home` общие на файл, поэтому здесь состояние
 * может появиться только от middleware главной — иначе шапка осталась бы white.
 */
registerEndpoint('/api/home', () => ({
  data: {
    slides: [
      {
        id: '901',
        title: 'Светлый баннер',
        imageSrc: '/images/home/intro-1.png',
        imageAlt: 'Светлый баннер',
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
}))

describe('главная — вариант шапки на первом SSR-кадре', () => {
  it('страница объявляет middleware, который заполняет theme', async () => {
    const Probe = defineComponent({
      name: 'HomeIntroBannerRouteProbe',
      setup() {
        const meta = useRouter().resolve('/').matched.at(-1)?.meta

        return () =>
          h('div', {
            'data-middleware': JSON.stringify(meta?.middleware ?? null),
            'data-overlay': String(Boolean(meta?.headerOverlay)),
          })
      },
    })

    const wrapper = await mountSuspended(Probe)

    expect(wrapper.attributes('data-overlay')).toBe('true')
    expect(JSON.parse(wrapper.attributes('data-middleware') ?? 'null')).toContain(
      'home-intro-banner',
    )
  })

  it('светлый баннер из API: layout без правок состояния рендерит шапку в black', async () => {
    const Probe = defineComponent({
      name: 'HomeIntroBannerLayoutProbe',
      async setup() {
        const router = useRouter()
        // Стартовый маршрут уже '/', нужен реальный переход — он и запускает middleware главной.
        await router.replace('/about')
        await router.replace('/')

        return () => h(DefaultLayout, null, { default: () => h('div') })
      },
    })

    const wrapper = await mountSuspended(Probe)

    try {
      expect(wrapper.find('header').attributes('data-overlay')).toBe('true')
      expect(wrapper.find('header').attributes('data-variant')).toBe('black')
    } finally {
      // Шапка держит отложенный замер высоты: без размонтирования его таймаут
      // переживает окружение теста и падает на снятом `document`.
      wrapper.unmount()
    }
  })
})
