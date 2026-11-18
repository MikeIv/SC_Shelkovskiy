import { describe, expect, it, vi } from 'vitest'
import { createError } from 'h3'
import { mountSuspended, registerEndpoint } from '@nuxt/test-utils/runtime'
import { TenantsProbe } from './support/TenantsProbe'

/** Уже смапленный ответ прокси: заголовок, SEO и блок `hero`. */
const envelope = {
  data: {
    slug: 'tenants',
    title: 'Арендаторам',
    seo: { title: 'Аренда ТРЦ «Щёлковский»', description: 'Площади для ритейла', ogImage: '' },
    form: null,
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
    tabsPoints: null,
    brands: [],
    promoCards: [],
  },
}

describe('useTenantsPage', () => {
  it('берёт заголовок, героя и SEO из ручки', async () => {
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
    expect(wrapper.attributes('data-seo-title')).toBe('Аренда ТРЦ «Щёлковский»')
  })

  it('при ошибке ручки оставляет героя из мока', async () => {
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
    expect(wrapper.attributes('data-seo-title')).toBe('Арендаторам')
  })
})
