import { describe, expect, it, vi } from 'vitest'
import { createError } from 'h3'
import { mountSuspended, registerEndpoint } from '@nuxt/test-utils/runtime'
import { TenantsProbe } from './support/TenantsProbe'

/** Уже смапленный ответ прокси: заголовок, SEO и блоки страницы из админки. */
const envelope = {
  data: {
    slug: 'tenants',
    title: 'Арендаторам',
    seo: { title: 'Аренда ТРЦ «Щёлковский»', description: 'Площади для ритейла', ogImage: '' },
    form: { kind: 'lease', title: 'Присоединяйтесь к Щёлковскому', description: '' },
    contactCard: {
      title: 'Контакты для связи',
      phone: '+7 (499) 677-88-88',
      phoneHref: 'tel:+74996778888',
      phoneExt: '5151, 4779, 5181',
      email: 'arenda@schelkovsky-trc.ru',
      emailHref: 'mailto:arenda@schelkovsky-trc.ru',
      file: 'https://cdn.example/presentation.pdf',
      fileLabel: 'Скачать презентацию',
      fileNote: 'Презентация ТРЦ',
    },
    mapRoute: null,
    documents: [],
    scheme: null,
    text: null,
    mediaTexts: [],
    awards: null,
    hero: {
      title: 'Арендаторам ТРЦ «Щёлковский»',
      description: 'Первый современный комплекс в ВАО',
      image: '/images/cms/tenants-hero.webp',
      buttons: [{ label: 'Войти в личный кабинет', url: '/login' }],
      tariffs: [],
      note: '',
    },
    tariffs: null,
    steps: null,
    benefits: [],
    features: null,
    stats: {
      title: 'Цифры из CMS',
      description: 'Описание цифр',
      image: '',
      video: '',
      items: [{ value: '157 000 м²', label: 'Общая площадь комплекса' }],
    },
    tabsPoints: {
      title: 'Преимущества из CMS',
      items: [
        {
          title: 'Идеальная локация',
          html: '',
          image: 'https://cdn.example/advantages.jpg',
          points: ['Пункт преимущества'],
        },
      ],
    },
    brands: [],
    promoCards: [],
  },
}

describe('useTenantsPage', () => {
  it('берёт заголовок, героя, блоки и SEO из ручки', async () => {
    registerEndpoint('/api/pages/tenants', () => envelope)

    const wrapper = await mountSuspended(TenantsProbe)

    await vi.waitFor(() =>
      expect(wrapper.attributes('data-hero-image')).toBe('/images/cms/tenants-hero.webp'),
    )
    expect(wrapper.attributes('data-title')).toBe('Арендаторам')
    expect(wrapper.attributes('data-hero-title')).toBe('Арендаторам ТРЦ «Щёлковский»')
    expect(wrapper.attributes('data-hero-description')).toBe('Первый современный комплекс в ВАО')
    expect(wrapper.attributes('data-hero-alt')).toBe('Арендаторам ТРЦ «Щёлковский»')
    expect(wrapper.attributes('data-cta-label')).toBe('Войти в личный кабинет')
    expect(wrapper.attributes('data-cta-to')).toBe('/login')
    expect(wrapper.attributes('data-stats-title')).toBe('Цифры из CMS')
    expect(wrapper.attributes('data-stat-value')).toBe('157 000 м²')
    expect(wrapper.attributes('data-advantages-title')).toBe('Преимущества из CMS')
    expect(wrapper.attributes('data-advantage-image')).toBe('https://cdn.example/advantages.jpg')
    expect(wrapper.attributes('data-form-title')).toBe('Присоединяйтесь к Щёлковскому')
    expect(wrapper.attributes('data-form-kind')).toBe('lease')
    expect(wrapper.attributes('data-contact-title')).toBe('Контакты для связи')
    expect(wrapper.attributes('data-contact-phone')).toBe('tel:+74996778888')
    expect(wrapper.attributes('data-contact-ext')).toBe('5151, 4779, 5181')
    expect(wrapper.attributes('data-contact-email')).toBe('mailto:arenda@schelkovsky-trc.ru')
    expect(wrapper.attributes('data-presentation')).toBe('https://cdn.example/presentation.pdf')
    expect(wrapper.attributes('data-seo-title')).toBe('Аренда ТРЦ «Щёлковский»')
  })

  it('при ошибке ручки оставляет страницу на моках', async () => {
    registerEndpoint('/api/pages/tenants', () => {
      throw createError({ statusCode: 503, statusMessage: 'API upstream is not configured' })
    })

    const wrapper = await mountSuspended(TenantsProbe)

    await vi.waitFor(() => expect(wrapper.attributes('data-error')).toBe('true'))
    expect(wrapper.attributes('data-title')).toBe('Арендаторам')
    expect(wrapper.attributes('data-hero-title')).toBe('Арендаторам ТРЦ «Щёлковский»')
    expect(wrapper.attributes('data-hero-description')).toContain('многофункциональный комплекс')
    expect(wrapper.attributes('data-hero-image')).toBe('/images/tenants/hero.jpg')
    expect(wrapper.attributes('data-hero-alt')).toBe(
      'Ночной фасад торгово-развлекательного центра «Щёлковский»',
    )
    expect(wrapper.attributes('data-cta-label')).toBe('Войти в личный кабинет')
    expect(wrapper.attributes('data-cta-to')).toBe('/login')
    expect(wrapper.attributes('data-stats-title')).toBe('Цифры, которые говорят сами за себя')
    expect(wrapper.attributes('data-advantages-title')).toBe('Ключевые преимущества для бизнеса')
    expect(wrapper.attributes('data-form-title')).toBe('Присоединяйтесь к Щёлковскому')
    expect(wrapper.attributes('data-contact-phone')).toBe('tel:+74996778888')
    expect(wrapper.attributes('data-presentation')).toBe('')
    expect(wrapper.attributes('data-seo-title')).toBe('Арендаторам')
  })
})
