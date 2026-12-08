import { describe, expect, it, vi } from 'vitest'
import { createError } from 'h3'
import { mountSuspended, registerEndpoint } from '@nuxt/test-utils/runtime'
import { RulesPageProbe } from './support/RulesPageProbe'

/**
 * Страница `/rules`: документы из блока `documents` и раздел политики, которого в CMS нет.
 * Файл политики лежит в `public/files` — ссылка остаётся живой и при пустом ответе API.
 */
const envelope = {
  data: {
    slug: 'rules',
    title: 'Правила',
    documents: [{ title: 'Правила посещения', url: 'https://cdn.example/visit.pdf' }],
    seo: {
      title: 'Правила ТРЦ «Щёлковский»',
      description: 'Документы с правилами',
      keywords: 'правила',
      ogImage: '',
    },
  },
}

const policyTitle = 'Политика конфиденциальности и обработки персональных данных'

describe('pages/rules', () => {
  it('после документов CMS выводит раздел политики со ссылкой на файл', async () => {
    registerEndpoint('/api/pages/rules', () => envelope)

    const wrapper = await mountSuspended(RulesPageProbe)

    await vi.waitFor(() => expect(wrapper.text()).toContain('Правила посещения'))

    expect(wrapper.find('h1').text()).toBe('Правила')
    expect(wrapper.find('ul[aria-label="Документы с правилами"]').exists()).toBe(true)

    const policy = wrapper.find('section#policy')

    expect(policy.exists()).toBe(true)
    expect(policy.find('h2').text()).toBe(policyTitle)
    expect(policy.find('ul').attributes('aria-label')).toBe('Документы политики')

    const link = policy.find('a')

    expect(link.text()).toContain(policyTitle)
    expect(link.attributes('href')).toBe('/files/privacy-policy.pdf')
    expect(link.attributes('target')).toBe('_blank')
  })

  it('оставляет раздел политики, когда ручка отвечает ошибкой', async () => {
    registerEndpoint('/api/pages/rules', () => {
      throw createError({ statusCode: 503, statusMessage: 'API upstream is not configured' })
    })

    const wrapper = await mountSuspended(RulesPageProbe)

    await vi.waitFor(() => expect(wrapper.text()).toContain('Не удалось загрузить документы'))

    const policy = wrapper.find('section#policy')

    expect(policy.exists()).toBe(true)
    expect(policy.find('a').attributes('href')).toBe('/files/privacy-policy.pdf')
  })
})
