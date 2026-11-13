import { describe, expect, it, vi } from 'vitest'
import { createError, readMultipartFormData } from 'h3'
import type { H3Event } from 'h3'
import { mountSuspended, registerEndpoint } from '@nuxt/test-utils/runtime'
import { multipartToRecord } from '#shared/api/multipart'
import { FormProbe } from './support/FormProbe'

/**
 * Отправка формы в режиме прокси (`.env`: пустой `NUXT_PUBLIC_API_BASE`): клиент шлёт
 * на свою ручку Nitro `FormData`, а не путь Laravel — тело собирает контракт `feedbackMutation`.
 */
describe('useApiMutation', () => {
  it('шлёт multipart на ручку Nitro с полями формы', async () => {
    let method = ''
    let received: unknown = null

    registerEndpoint('/api/forms/feedback', {
      method: 'POST',
      handler: async (event: H3Event) => {
        method = event.method
        received = multipartToRecord((await readMultipartFormData(event)) ?? [])
        return { data: { id: 154 } }
      },
    })

    const wrapper = await mountSuspended(FormProbe)

    expect(wrapper.attributes('data-state')).toBe('idle')

    await wrapper.trigger('click')

    await vi.waitFor(() => expect(wrapper.attributes('data-state')).toBe('ok'))
    expect(method).toBe('POST')
    expect(received).toEqual({
      consent: '1',
      topic: 'general',
      name: 'Иван Иванов',
      phone: '+7 (499) 677-88-77',
      email: 'ivan@example.com',
      message: 'Здравствуйте',
    })
  })

  it('показывает текст ошибки полей из ответа ручки', async () => {
    registerEndpoint('/api/forms/feedback', {
      method: 'POST',
      handler: () => {
        throw createError({
          statusCode: 422,
          message: 'Feedback form validation failed',
          data: { message: 'Вы должны принять consent.', errors: { consent: ['Нужно согласие'] } },
        })
      },
    })

    const wrapper = await mountSuspended(FormProbe)

    await wrapper.trigger('click')

    await vi.waitFor(() =>
      expect(wrapper.attributes('data-state')).toBe('Вы должны принять consent.'),
    )
  })
})
