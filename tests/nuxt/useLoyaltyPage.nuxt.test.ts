import { describe, expect, it, vi } from 'vitest'
import { createError } from 'h3'
import { mountSuspended, registerEndpoint } from '@nuxt/test-utils/runtime'
import { LoyaltyProbe } from './support/LoyaltyProbe'

/** Уже смапленный ответ прокси: заголовок, SEO и блок `hero` заглушки. */
const envelope = {
  data: {
    slug: 'loyalty',
    title: 'Программа лояльности',
    seo: {
      title: 'Программа лояльности ТРЦ «Щёлковский»',
      description: 'Скоро запуск программы',
      ogImage: '',
    },
    form: null,
    mapRoute: null,
    documents: [],
    scheme: null,
    text: null,
    mediaTexts: [],
    awards: null,
    hero: {
      title: 'Программа лояльности ТРЦ «Щёлковский»',
      description: 'Совсем скоро вы сможете обменивать баллы на скидки и подарки',
      image: '/images/cms/loyalty-hero.jpg',
      buttons: [{ label: 'Подписаться на рассылку', url: '/' }],
      tariffs: [],
      note: '',
    },
    tariffs: null,
    steps: null,
    benefits: [],
    features: null,
    tabsPoints: null,
    brands: [],
    promoCards: [],
  },
}

describe('useLoyaltyPage', () => {
  it('берёт заголовок, первый блок и SEO из ручки', async () => {
    registerEndpoint('/api/pages/loyalty', () => envelope)

    const wrapper = await mountSuspended(LoyaltyProbe)

    await vi.waitFor(() =>
      expect(wrapper.attributes('data-hero-image')).toBe('/images/cms/loyalty-hero.jpg'),
    )
    expect(wrapper.attributes('data-title')).toBe('Программа лояльности')
    expect(wrapper.attributes('data-hero-title')).toBe('Программа лояльности ТРЦ «Щёлковский»')
    expect(wrapper.attributes('data-hero-description')).toContain('обменивать баллы')
    expect(wrapper.attributes('data-hero-image-mobile')).toBe(
      '/images/loyalty/soon-hero-mobile.jpg',
    )
    expect(wrapper.attributes('data-cta-label')).toBe('Подписаться на рассылку')
    expect(wrapper.attributes('data-cta-to')).toBe('/')
    expect(wrapper.attributes('data-seo-title')).toBe('Программа лояльности ТРЦ «Щёлковский»')
  })

  it('при ошибке ручки оставляет заглушку из мока', async () => {
    registerEndpoint('/api/pages/loyalty', () => {
      throw createError({ statusCode: 503, statusMessage: 'API upstream is not configured' })
    })

    const wrapper = await mountSuspended(LoyaltyProbe)

    await vi.waitFor(() => expect(wrapper.attributes('data-error')).toBe('true'))
    expect(wrapper.attributes('data-title')).toBe('Программа лояльности')
    expect(wrapper.attributes('data-hero-title')).toBe(
      'Скоро! Программа лояльности ТРЦ «Щёлковский»',
    )
    expect(wrapper.attributes('data-hero-description')).toBe('Следите за новостями')
    expect(wrapper.attributes('data-hero-image')).toBe('/images/loyalty/soon-hero-desktop.jpg')
    expect(wrapper.attributes('data-cta-label')).toBe('')
    expect(wrapper.attributes('data-seo-title')).toBe('Программа лояльности')
  })
})
