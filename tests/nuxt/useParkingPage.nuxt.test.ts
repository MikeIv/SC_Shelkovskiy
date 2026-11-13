import { describe, expect, it, vi } from 'vitest'
import { createError } from 'h3'
import { mountSuspended, registerEndpoint } from '@nuxt/test-utils/runtime'
import { ParkingProbe } from './support/ParkingProbe'

/** Уже смапленный ответ прокси: уровень без картинки и блок без картинки. */
const envelope = {
  data: {
    slug: 'parking',
    title: 'Парковка',
    seo: { title: 'Парковка ТРЦ «Щёлковский»', description: 'Схема и тарифы', ogImage: '' },
    scheme: {
      title: 'Схема парковки',
      caption: 'Наша парковка разделена на цветовые зоны.',
      levels: [
        { label: '-2', image: '' },
        { label: '-3', image: '/images/parking/floor-3.webp' },
      ],
    },
    mediaTexts: [
      {
        title: 'Станции заряда',
        html: '<p>Зарядка на -2 этаже</p>',
        image: '/images/parking/charge.webp',
        imagePosition: 'left',
      },
      {
        title: 'Без картинки',
        html: '<p>Текст</p>',
        image: '',
        imagePosition: 'right',
      },
    ],
  },
}

describe('useParkingPage', () => {
  it('берёт схему и media_text из ручки, уровень без картинки показывает карту мока', async () => {
    registerEndpoint('/api/pages/parking', () => envelope)

    const wrapper = await mountSuspended(ParkingProbe)

    /** Ждём ответ ручки: у мока `mediaTexts` пустой, поэтому это надёжный признак. */
    await vi.waitFor(() => expect(wrapper.attributes('data-media')).toBe('1'))
    expect(wrapper.attributes('data-scheme-title')).toBe('Схема парковки')
    expect(wrapper.attributes('data-levels')).toBe('-2,-3')
    expect(wrapper.attributes('data-images')).toBe(
      '/images/parking/map.webp,/images/parking/floor-3.webp',
    )
    expect(wrapper.attributes('data-seo-title')).toBe('Парковка ТРЦ «Щёлковский»')
  })

  it('при ошибке ручки оставляет схему и заголовок из мока', async () => {
    registerEndpoint('/api/pages/parking', () => {
      throw createError({ statusCode: 503, statusMessage: 'API upstream is not configured' })
    })

    const wrapper = await mountSuspended(ParkingProbe)

    await vi.waitFor(() => expect(wrapper.attributes('data-error')).toBe('true'))
    expect(wrapper.attributes('data-title')).toBe('Парковка')
    expect(wrapper.attributes('data-levels')).toBe('-2,-3,-4')
    expect(wrapper.attributes('data-images')).toBe(
      '/images/parking/map.webp,/images/parking/map.webp,/images/parking/map.webp',
    )
    expect(wrapper.attributes('data-seo-title')).toBe('Парковка')
  })
})
