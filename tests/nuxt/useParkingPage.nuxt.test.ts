import { describe, expect, it, vi } from 'vitest'
import { createError } from 'h3'
import { mountSuspended, registerEndpoint } from '@nuxt/test-utils/runtime'
import { ParkingProbe } from './support/ParkingProbe'

/** Уже смапленный ответ прокси: герой, схема, media_text, абонементы и льготы. */
const envelope = {
  data: {
    slug: 'parking',
    title: 'Парковка',
    seo: { title: 'Парковка ТРЦ «Щёлковский»', description: 'Схема и тарифы', ogImage: '' },
    form: null,
    mapRoute: null,
    documents: [],
    awards: null,
    hero: {
      title: 'Парковка',
      description: 'Въезд по парковочным картам',
      image: '',
      buttons: [{ label: 'Правила парковки', url: '/rules' }],
      tariffs: [{ label: 'Первые 2 часа', price: '100 руб.' }],
      note: 'Первые 15 минут бесплатно',
    },
    scheme: {
      title: 'Схема парковки',
      caption: 'Наша парковка разделена на цветовые зоны.',
      levels: [
        { label: '-2', image: '' },
        { label: '-3', image: '/images/parking/floor-3.webp' },
      ],
    },
    text: null,
    mediaTexts: [
      {
        title: 'Станции заряда',
        html: '<p>Зарядка на -2 этаже</p>',
        image: '/images/parking/charge.jpg',
        imagePosition: 'left',
      },
      {
        title: 'Без картинки',
        html: '<p>Текст</p>',
        image: '',
        imagePosition: 'right',
      },
    ],
    tariffs: {
      title: 'Абонемент',
      description: 'Новые условия',
      items: [
        { label: 'Автомобили', price: '15 000', unit: 'руб./месяц', image: '' },
        { label: 'Мотоциклы', price: '8 000', unit: 'руб./месяц', image: '' },
      ],
      note: '<p>Звоните по телефону</p>',
    },
    steps: {
      title: 'Дарим бесплатную парковку',
      description: 'Парковка бесплатна до конца дня.',
      itemsTitle: 'Условия',
      items: [
        {
          number: '01',
          title: '',
          text: 'Совершите покупку',
          image: '',
        },
      ],
    },
    benefits: [
      {
        title: 'Льготы',
        groups: [
          {
            title: 'Для многодетной семьи',
            description: '',
            rates: [{ label: 'Первые 3 ч', value: 'Бесплатно' }],
            notes: ['Валидация на стойке'],
          },
        ],
      },
      {
        title: 'Специальные условия',
        groups: [
          {
            title: '',
            description: 'Для посетителей МФЦ',
            rates: [{ label: 'Первые 3 ч', value: 'Бесплатно' }],
            notes: [],
          },
        ],
      },
    ],
    features: null,
    tabsPoints: null,
  },
}

describe('useParkingPage', () => {
  it('берёт героя, схему, media_text, абонементы и льготы из ручки', async () => {
    registerEndpoint('/api/pages/parking', () => envelope)
    registerEndpoint('/api/pages/rules', () => ({
      data: {
        slug: 'rules',
        title: 'Правила',
        seo: null,
        documents: [
          { title: 'Правила посещения ТРЦ «Щёлковский»', url: 'https://files.example/visit.pdf' },
          { title: 'Правила парковки автомобилей', url: 'https://files.example/parking.pdf' },
        ],
      },
    }))

    const wrapper = await mountSuspended(ParkingProbe)

    /** Ждём ответ ручки: у fallback `steps` длинный заголовок мока. */
    await vi.waitFor(() =>
      expect(wrapper.attributes('data-steps-title')).toBe('Дарим бесплатную парковку'),
    )
    expect(wrapper.attributes('data-hero-title')).toBe('Парковка')
    expect(wrapper.attributes('data-hero-description')).toBe('Въезд по парковочным картам')
    expect(wrapper.attributes('data-hero-tariffs')).toBe('Первые 2 часа')
    /** Ссылка из CMS ведёт на `/rules`, а кнопка открывает документ правил парковки. */
    await vi.waitFor(() =>
      expect(wrapper.attributes('data-rules-href')).toBe('https://files.example/parking.pdf'),
    )
    expect(wrapper.attributes('data-scheme-title')).toBe('Схема парковки')
    expect(wrapper.attributes('data-levels')).toBe('-2,-3')
    expect(wrapper.attributes('data-images')).toBe(
      '/images/parking/map.webp,/images/parking/floor-3.webp',
    )
    expect(wrapper.attributes('data-tariffs-title')).toBe('Абонемент')
    expect(wrapper.attributes('data-steps')).toBe('true')
    expect(wrapper.attributes('data-steps-title')).toBe('Дарим бесплатную парковку')
    expect(wrapper.attributes('data-benefits')).toBe('Льготы,Специальные условия')
    expect(wrapper.attributes('data-seo-title')).toBe('Парковка ТРЦ «Щёлковский»')
  })

  it('при ошибке ручки оставляет героя, секции и схему из мока', async () => {
    registerEndpoint('/api/pages/parking', () => {
      throw createError({ statusCode: 503, statusMessage: 'API upstream is not configured' })
    })
    registerEndpoint('/api/pages/rules', () => ({
      data: { slug: 'rules', title: 'Правила', seo: null, documents: [] },
    }))

    const wrapper = await mountSuspended(ParkingProbe)

    await vi.waitFor(() => expect(wrapper.attributes('data-error')).toBe('true'))
    expect(wrapper.attributes('data-title')).toBe('Парковка')
    expect(wrapper.attributes('data-hero-title')).toBe('Парковка')
    expect(wrapper.attributes('data-hero-description')).toContain('Въезд и выезд')
    expect(wrapper.attributes('data-hero-tariffs')).toBe('Первые 2 часа**,3-й и каждый последующий')
    /** Документа правил нет — кнопка остаётся со ссылкой из мока. */
    expect(wrapper.attributes('data-rules-href')).toBe('/rules')
    expect(wrapper.attributes('data-levels')).toBe('-2,-3,-4')
    expect(wrapper.attributes('data-images')).toBe(
      '/images/parking/map.webp,/images/parking/map.webp,/images/parking/map.webp',
    )
    expect(wrapper.attributes('data-tariffs-title')).toBe('Абонемент на парковку в ТРЦ Щёлковский')
    expect(wrapper.attributes('data-steps')).toBe('true')
    expect(wrapper.attributes('data-steps-title')).toContain('Дарим бесплатную парковку')
    expect(wrapper.attributes('data-media')).toBe('1')
    expect(wrapper.attributes('data-benefits')).toBe('Льготы,Специальные условия')
    expect(wrapper.attributes('data-seo-title')).toBe('Парковка')
  })
})
