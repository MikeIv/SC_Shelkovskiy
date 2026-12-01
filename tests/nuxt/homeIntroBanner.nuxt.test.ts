import { defineComponent, h } from 'vue'
import { describe, expect, it, vi } from 'vitest'
import { mountSuspended, registerEndpoint } from '@nuxt/test-utils/runtime'
import type { HomeIntroBannerTheme, HomeIntroSlide } from '#shared/types/home'
import { headerVariantForIntroBanner } from '#shared/utils/homeIntroBannerTheme'
import homeIntroBannerMiddleware from '~/middleware/home-intro-banner'
import DefaultLayout from '~/layouts/default.vue'

function stubHomeApi(theme: HomeIntroBannerTheme = 'light') {
  registerEndpoint('/api/home', () => ({
    data: {
      slides: [
        {
          id: '901',
          title: 'Баннер',
          imageSrc: '/images/home/intro-1.png',
          imageAlt: 'Баннер',
          theme,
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
}

function slideWithTheme(theme?: HomeIntroBannerTheme): HomeIntroSlide[] {
  return [
    {
      id: '901',
      title: 'Баннер',
      imageSrc: '/images/home/intro-1.png',
      imageAlt: 'Баннер',
      ...(theme ? { theme } : {}),
    },
  ]
}

/**
 * Состояние задаётся напрямую: `useState` и кэш `/api/home` общие на файл, поэтому случай
 * «theme приходит только из middleware» вынесен в homeIntroBannerLayout.nuxt.test.ts.
 */
async function mountLayoutWithBanner(
  navigate: (router: ReturnType<typeof useRouter>) => Promise<unknown>,
  theme?: HomeIntroBannerTheme,
) {
  const Probe = defineComponent({
    name: 'HomeIntroBannerLayoutProbe',
    async setup() {
      // Стартовый маршрут уже '/', поэтому нужен реальный переход — он и запускает middleware.
      await navigate(useRouter())
      useHomeIntroBannerTheme().setHomeIntroSlides(slideWithTheme(theme))

      return () => h(DefaultLayout, null, { default: () => h('div') })
    },
  })

  return mountSuspended(Probe)
}

async function toHome(router: ReturnType<typeof useRouter>) {
  await router.replace('/about')
  return router.replace('/')
}

describe('home intro banner — шапка по теме баннера', () => {
  it('middleware выставляет theme до расчёта варианта шапки', async () => {
    stubHomeApi('light')

    const Probe = defineComponent({
      name: 'HomeIntroBannerMiddlewareProbe',
      async setup() {
        const route = useRoute()
        await homeIntroBannerMiddleware(route, route)

        const { bannerTheme } = useHomeIntroBannerTheme()
        const headerVariant = computed(() => headerVariantForIntroBanner(bannerTheme.value))

        return () =>
          h('div', {
            'data-banner-theme': bannerTheme.value ?? '',
            'data-header-variant': headerVariant.value,
          })
      },
    })

    const wrapper = await mountSuspended(Probe)

    await vi.waitFor(() => expect(wrapper.attributes('data-banner-theme')).toBe('light'))
    expect(wrapper.attributes('data-header-variant')).toBe('black')
  })

  it('тёмный баннер: layout рендерит шапку в white', async () => {
    stubHomeApi('light')

    const wrapper = await mountLayoutWithBanner(toHome, 'dark')

    try {
      expect(wrapper.find('header').attributes('data-overlay')).toBe('true')
      expect(wrapper.find('header').attributes('data-variant')).toBe('white')
    } finally {
      // Шапка держит отложенный замер высоты: без размонтирования его таймаут
      // переживает окружение теста и падает на снятом `document`.
      wrapper.unmount()
    }
  })

  it('без theme у шапки остаётся white', async () => {
    stubHomeApi('light')

    const wrapper = await mountLayoutWithBanner(toHome)

    try {
      expect(wrapper.find('header').attributes('data-variant')).toBe('white')
    } finally {
      wrapper.unmount()
    }
  })

  it('смешанный баннер: шапка остаётся white', async () => {
    stubHomeApi('light')

    const wrapper = await mountLayoutWithBanner(toHome, 'mix')

    try {
      expect(wrapper.find('header').attributes('data-variant')).toBe('white')
    } finally {
      wrapper.unmount()
    }
  })

  it('вне главной светлый баннер не меняет шапку', async () => {
    stubHomeApi('light')

    const wrapper = await mountLayoutWithBanner((router) => router.replace('/about'), 'light')

    try {
      expect(wrapper.find('header').attributes('data-variant')).toBe('white')
    } finally {
      wrapper.unmount()
    }
  })
})
