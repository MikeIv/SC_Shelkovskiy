import { describe, expect, it, vi } from 'vitest'
import { createError } from 'h3'
import { mountSuspended, registerEndpoint } from '@nuxt/test-utils/runtime'
import { GiftCardsProbe } from './support/GiftCardsProbe'

/** Уже смапленный ответ прокси: герой, преимущества, шаги и вопросы с HTML-ответами. */
const envelope = {
  data: {
    slug: 'gift-cards',
    title: 'Подарочные карты «Щёлковский»',
    seo: {
      title: 'Подарочные карты ТРЦ «Щёлковский»',
      description: 'Универсальный подарок',
      ogImage: 'https://cdn.example/og.png',
    },
    form: null,
    contactCard: null,
    mapRoute: null,
    documents: [],
    scheme: null,
    text: null,
    mediaTexts: [],
    awards: null,
    hero: {
      title: 'Подарите впечатления',
      description: 'Карта на любую сумму',
      image: 'https://cdn.example/card.png',
      buttons: [],
      tariffs: [],
      note: '',
    },
    tariffs: null,
    steps: {
      title: 'Три шага до подарка',
      description: '',
      itemsTitle: '',
      items: [
        { number: '01', title: '', text: 'Купите карту на стойке', image: '' },
        { number: '02', title: '', text: 'Пополните баланс', image: '' },
      ],
    },
    benefits: [],
    features: {
      title: 'Почему это удобно',
      description: '',
      image: 'https://cdn.example/promo.webp',
      items: [
        { title: 'Работает везде', text: 'Во всех магазинах', image: '', icon: '' },
        { title: 'Мгновенное зачисление', text: 'Деньги сразу', image: '', icon: '' },
      ],
    },
    stats: null,
    directions: null,
    tabsPoints: null,
    faq: {
      title: 'Частые вопросы о карте',
      items: [
        { question: 'Где купить?', answer: '<p>На стойке информации</p>' },
        {
          question: 'Как проверить баланс?',
          answer: '<p>В онлайн-кабинете</p><p>Круглосуточно</p>',
        },
      ],
    },
    brands: [],
    promoCards: [],
  },
}

describe('useGiftCardsPage', () => {
  it('берёт героя, преимущества, шаги, вопросы и SEO из ручки', async () => {
    registerEndpoint('/api/pages/gift-cards', () => envelope)

    const wrapper = await mountSuspended(GiftCardsProbe)

    /** Ждём ответ ручки: у fallback другой заголовок блока вопросов. */
    await vi.waitFor(() =>
      expect(wrapper.attributes('data-faq-title')).toBe('Частые вопросы о карте'),
    )
    expect(wrapper.attributes('data-error')).toBe('false')
    expect(wrapper.attributes('data-title')).toBe('Подарочные карты «Щёлковский»')
    expect(wrapper.attributes('data-hero-title')).toBe('Подарите впечатления')
    expect(wrapper.attributes('data-hero-image')).toBe('https://cdn.example/card.png')
    expect(wrapper.attributes('data-features-title')).toBe('Почему это удобно')
    expect(wrapper.attributes('data-features')).toBe('2')
    expect(wrapper.attributes('data-features-image')).toBe('https://cdn.example/promo.webp')
    expect(wrapper.attributes('data-how-title')).toBe('Три шага до подарка')
    expect(wrapper.attributes('data-steps')).toBe('2')
    expect(wrapper.attributes('data-faq')).toBe('2')
    expect(wrapper.attributes('data-answer')).toBe('<p>На стойке информации</p>')
    expect(wrapper.attributes('data-seo-title')).toBe('Подарочные карты ТРЦ «Щёлковский»')
  })

  it('при ошибке ручки оставляет блоки и SEO из мока', async () => {
    registerEndpoint('/api/pages/gift-cards', () => {
      throw createError({ statusCode: 503, statusMessage: 'API upstream is not configured' })
    })

    const wrapper = await mountSuspended(GiftCardsProbe)

    await vi.waitFor(() => expect(wrapper.attributes('data-error')).toBe('true'))
    expect(wrapper.attributes('data-title')).toBe('Подарочные карты')
    expect(wrapper.attributes('data-hero-title')).toBe('Подарочные карты')
    expect(wrapper.attributes('data-hero-image')).toBe('/images/gift-cards/gift-card-2.png')
    expect(wrapper.attributes('data-features')).toBe('4')
    expect(wrapper.attributes('data-features-image')).toBe('/images/gift-cards/features-promo.webp')
    expect(wrapper.attributes('data-how-title')).toBe('Как это работает')
    expect(wrapper.attributes('data-steps')).toBe('3')
    expect(wrapper.attributes('data-faq-title')).toBe('Ответы на вопросы')
    expect(wrapper.attributes('data-faq')).toBe('5')
    expect(wrapper.attributes('data-seo-title')).toBe('Подарочные карты')
  })
})
