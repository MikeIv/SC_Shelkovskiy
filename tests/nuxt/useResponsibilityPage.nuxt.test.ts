import { describe, expect, it, vi } from 'vitest'
import { createError } from 'h3'
import { mountSuspended, registerEndpoint } from '@nuxt/test-utils/runtime'
import { ResponsibilityProbe } from './support/ResponsibilityProbe'

/** Уже смапленный ответ прокси: награды пришли блоком страницы. */
const envelope = {
  data: {
    slug: 'responsibility',
    title: 'Социальная ответственность',
    seo: { title: 'Социальная ответственность ТРЦ', description: null, ogImage: '' },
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
  it('берёт награды из блока awards и SEO из ручки', async () => {
    registerEndpoint('/api/pages/responsibility', () => envelope)

    const wrapper = await mountSuspended(ResponsibilityProbe)

    await vi.waitFor(() => expect(wrapper.attributes('data-awards')).toBe('2'))
    expect(wrapper.attributes('data-awards-title')).toBe('Награды и социальные активности')
    expect(wrapper.attributes('data-first')).toBe('CRE Awards')
    expect(wrapper.attributes('data-seo-title')).toBe('Социальная ответственность ТРЦ')
  })

  it('при ошибке ручки отдаёт награды из мока', async () => {
    registerEndpoint('/api/pages/responsibility', () => {
      throw createError({ statusCode: 503, statusMessage: 'API upstream is not configured' })
    })

    const wrapper = await mountSuspended(ResponsibilityProbe)

    await vi.waitFor(() => expect(wrapper.attributes('data-error')).toBe('true'))
    expect(wrapper.attributes('data-title')).toBe('Социальная ответственность')
    expect(wrapper.attributes('data-awards-title')).toBe('Награды и социальные активности')
    expect(Number(wrapper.attributes('data-awards'))).toBeGreaterThan(
      envelope.data.awards.items.length,
    )
    expect(wrapper.attributes('data-seo-title')).toBe('Социальная ответственность')
  })
})
