import { describe, expect, it, vi } from 'vitest'
import { createError } from 'h3'
import { mountSuspended, registerEndpoint } from '@nuxt/test-utils/runtime'
import { ResponsibilityProbe } from './support/ResponsibilityProbe'

/** Уже смапленный ответ прокси: герой, принципы, инициативы и награды. */
const envelope = {
  data: {
    slug: 'responsibility',
    title: 'Социальная ответственность',
    seo: { title: 'Социальная ответственность ТРЦ', description: null, ogImage: '' },
    form: null,
    mapRoute: null,
    documents: [],
    scheme: null,
    text: null,
    mediaTexts: [],
    hero: {
      title: 'Социальная ответственность',
      description: '',
      image: '/images/responsibility/hero.webp',
      imageMobile: '/images/responsibility/hero-mobile.webp',
      buttons: [],
      tariffs: [],
      note: '',
    },
    tariffs: null,
    steps: null,
    benefits: [],
    features: {
      title: 'Комфорт для всех',
      description: 'Доступная среда',
      items: [
        { title: 'Доступная среда', text: 'Пандусы', image: '', icon: '' },
        { title: 'Экология', text: 'Раздельный сбор', image: '', icon: '' },
      ],
    },
    tabsPoints: {
      title: 'Социальные инициативы',
      items: [
        { title: 'Среда для маломобильных', html: '<p>Пандусы</p>', image: '', points: [] },
        { title: 'Контейнер', html: '<p>Сбор вещей</p>', image: '', points: [] },
      ],
    },
    awards: {
      title: 'Награды и социальные активности',
      items: [
        { id: 'cre', title: 'CRE Awards', date: '26.06.2024', dateIso: '2024-06-26' },
        { id: 'kp', title: 'Топ-20 Москвы', date: '', dateIso: '' },
      ],
    },
  },
}

describe('useResponsibilityPage', () => {
  it('берёт героя, принципы, инициативы и награды из блоков', async () => {
    registerEndpoint('/api/pages/responsibility', () => envelope)

    const wrapper = await mountSuspended(ResponsibilityProbe)

    await vi.waitFor(() => expect(wrapper.attributes('data-awards')).toBe('2'))
    expect(wrapper.attributes('data-hero-title')).toBe('Социальная ответственность')
    expect(wrapper.attributes('data-hero-image')).toBe('/images/responsibility/hero.webp')
    expect(wrapper.attributes('data-hero-mobile')).toBe('/images/responsibility/hero-mobile.webp')
    expect(wrapper.attributes('data-features-title')).toBe('Комфорт для всех')
    expect(wrapper.attributes('data-features')).toBe('2')
    expect(wrapper.attributes('data-tabs-title')).toBe('Социальные инициативы')
    expect(wrapper.attributes('data-tabs')).toBe('2')
    expect(wrapper.attributes('data-awards-title')).toBe('Награды и социальные активности')
    expect(wrapper.attributes('data-first')).toBe('CRE Awards')
    expect(wrapper.attributes('data-seo-title')).toBe('Социальная ответственность ТРЦ')
  })

  it('при ошибке ручки отдаёт блоки и награды из мока', async () => {
    registerEndpoint('/api/pages/responsibility', () => {
      throw createError({ statusCode: 503, statusMessage: 'API upstream is not configured' })
    })

    const wrapper = await mountSuspended(ResponsibilityProbe)

    await vi.waitFor(() => expect(wrapper.attributes('data-error')).toBe('true'))
    expect(wrapper.attributes('data-title')).toBe('Социальная ответственность')
    expect(wrapper.attributes('data-hero-image')).toBe('/images/responsibility/hero.jpg')
    expect(wrapper.attributes('data-hero-mobile')).toBe('/images/responsibility/hero.jpg')
    expect(wrapper.attributes('data-features-title')).toBe('Комфорт для всех и забота о будущем')
    expect(wrapper.attributes('data-features')).toBe('4')
    expect(wrapper.attributes('data-tabs-title')).toBe('Социальные инициативы')
    expect(wrapper.attributes('data-tabs')).toBe('2')
    expect(wrapper.attributes('data-awards-title')).toBe('Награды и социальные активности')
    expect(Number(wrapper.attributes('data-awards'))).toBeGreaterThan(
      envelope.data.awards.items.length,
    )
    expect(wrapper.attributes('data-seo-title')).toBe('Социальная ответственность')
  })
})
