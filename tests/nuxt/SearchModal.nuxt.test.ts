import { describe, expect, it, vi } from 'vitest'
import { nextTick } from 'vue'
import { createError } from 'h3'
import { mountSuspended, registerEndpoint } from '@nuxt/test-utils/runtime'
import SearchModal from '~/components/layout/SearchModal.vue'

/** Источники индекса: та же форма конвертов, что у своих ручек Nitro. */
function registerSources(): void {
  registerEndpoint('/api/tenants', () => ({
    data: {
      items: [
        { id: '1', title: 'ASKONA', floor: '2 этаж', to: '/shops/askona', searchTerms: ['аскона'] },
      ],
      filters: { categories: [], floors: [] },
      total: 1,
    },
  }))
  registerEndpoint('/api/feed', () => ({ data: { items: [], meta: null } }))
  registerEndpoint('/api/events', () => ({ data: { items: [], meta: null } }))
  registerEndpoint('/api/awards', () => ({ data: [] }))
}

function registerBrokenSources(): void {
  for (const path of ['/api/tenants', '/api/feed', '/api/events', '/api/awards']) {
    registerEndpoint(path, () => {
      throw createError({ statusCode: 503, statusMessage: 'API upstream is not configured' })
    })
  }
}

/** Модалка телепортируется в `body`: поле ищем в документе, как соседние тесты попапов. */
async function typeQuery(value: string): Promise<void> {
  const input = document.body.querySelector<HTMLInputElement>('input[type="search"]')

  if (!input) throw new Error('Нет поля поиска')

  input.value = value
  input.dispatchEvent(new Event('input', { bubbles: true }))
  await nextTick()
}

describe('SearchModal', () => {
  it('ищет по индексу из API: кириллический запрос находит латинский бренд', async () => {
    registerSources()
    const wrapper = await mountSuspended(SearchModal, { props: { open: true } })

    try {
      await typeQuery('аскона')

      await vi.waitFor(() => {
        expect(document.body.textContent).toContain('ASKONA')
      })

      expect(document.body.querySelector('h3')?.textContent).toContain('Магазины')
      expect(document.body.querySelector('a[href="/shops/askona"]')).not.toBeNull()
    } finally {
      wrapper.unmount()
    }
  })

  it('при недоступном API ищет по мок-индексу', async () => {
    registerBrokenSources()
    const wrapper = await mountSuspended(SearchModal, { props: { open: true } })

    try {
      await typeQuery('acoola')

      await vi.waitFor(() => {
        expect(document.body.textContent).toContain('Acoola')
      })

      expect(document.body.querySelector('h3')?.textContent).toContain('Магазины')
    } finally {
      wrapper.unmount()
    }
  })
})
