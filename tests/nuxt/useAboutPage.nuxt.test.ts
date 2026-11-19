import { describe, expect, it, vi } from 'vitest'
import { createError } from 'h3'
import { mountSuspended, registerEndpoint } from '@nuxt/test-utils/runtime'
import { AboutProbe } from './support/AboutProbe'

/** Уже смапленный ответ прокси: бегущая строка и карточки лояльности из CMS. */
const envelope = {
  data: {
    slug: 'about',
    title: 'О центре',
    seo: null,
    form: null,
    mapRoute: null,
    documents: [],
    scheme: null,
    text: null,
    mediaTexts: [],
    awards: null,
    hero: null,
    tariffs: null,
    steps: null,
    benefits: [],
    features: null,
    tabsPoints: null,
    brands: [
      {
        id: 'top',
        direction: 'rtl',
        items: [{ id: 'acoola', name: 'Acoola', imageSrc: '/images/a.png', imageAlt: '' }],
      },
      {
        id: 'bottom',
        direction: 'ltr',
        items: [{ id: 'befree', name: 'Befree', imageSrc: '/images/b.png', imageAlt: '' }],
      },
    ],
    promoCards: [
      {
        title: 'Программа лояльности',
        description: 'Привилегии',
        image: 'https://cdn.example/loyalty.png',
        to: '/loyalty',
        button: 'Участвовать',
      },
      {
        title: 'Подарочные карты',
        description: 'Свобода выбора',
        image: 'https://cdn.example/gift.png',
        to: '/gift-cards',
        button: '',
      },
    ],
  },
}

describe('useAboutPage', () => {
  it('берёт лид из блока text', async () => {
    registerEndpoint('/api/pages/about', () => ({
      data: {
        ...envelope.data,
        text: { title: 'Лид CMS', html: '<p>Текст CMS</p>' },
      },
    }))

    const wrapper = await mountSuspended(AboutProbe)

    await vi.waitFor(() => expect(wrapper.attributes('data-lead')).toBe('Лид CMS|<p>Текст CMS</p>'))
  })

  it('берёт ленту брендов и карточки из ручки', async () => {
    registerEndpoint('/api/pages/about', () => envelope)

    const wrapper = await mountSuspended(AboutProbe)

    await vi.waitFor(() => expect(wrapper.attributes('data-brands')).toBe('Acoola,Befree'))
    expect(wrapper.attributes('data-brands-demo')).toBe('false')
    expect(wrapper.attributes('data-promo')).toBe(
      'Программа лояльности:loyalty,Подарочные карты:gift',
    )
    /** «Текст кнопки» из CMS перекрывает текст сайта; пустое поле даёт `Купить`. */
    expect(wrapper.attributes('data-promo-links')).toBe('Участвовать,Купить')
    expect(wrapper.attributes('data-promo-demo')).toBe('false')
  })

  it('при ошибке ручки оставляет демо-ленту и демо-карточки', async () => {
    registerEndpoint('/api/pages/about', () => {
      throw createError({ statusCode: 503, statusMessage: 'API upstream is not configured' })
    })

    const wrapper = await mountSuspended(AboutProbe)

    await vi.waitFor(() => expect(wrapper.attributes('data-error')).toBe('true'))
    expect(wrapper.attributes('data-brands')).toContain('Acoola')
    expect(wrapper.attributes('data-brands-demo')).toBe('true')
    expect(wrapper.attributes('data-promo')).toBe(
      'Программа лояльности:loyalty,Подарочные карты:gift',
    )
    expect(wrapper.attributes('data-promo-demo')).toBe('true')
  })

  it('подменяет демо-данными пустые блоки CMS', async () => {
    registerEndpoint('/api/pages/about', () => ({
      data: { ...envelope.data, brands: [], promoCards: [] },
    }))

    const wrapper = await mountSuspended(AboutProbe)

    await vi.waitFor(() => expect(wrapper.attributes('data-brands-demo')).toBe('true'))
    expect(wrapper.attributes('data-brands')).toContain('Acoola')
    expect(wrapper.attributes('data-promo-demo')).toBe('true')
    expect(wrapper.attributes('data-promo-links')).toBe('Подробнее,Купить')
  })
})
