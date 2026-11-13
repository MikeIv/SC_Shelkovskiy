import { describe, expect, it, vi } from 'vitest'
import type { VueWrapper } from '@vue/test-utils'
import { createError, readBody } from 'h3'
import type { H3Event } from 'h3'
import { mountSuspended, registerEndpoint } from '@nuxt/test-utils/runtime'
import LayoutFooter from '~/components/layout/Footer.vue'

/**
 * Подписка в футере: форма проверяет поле и согласие сама, а отправку делает
 * контракт `subscriptionMutation` через ручку Nitro.
 */

function subscriptionEndpoint(onBody: (body: unknown) => void): void {
  registerEndpoint('/api/subscriptions', {
    method: 'POST',
    handler: async (event: H3Event) => {
      onBody(await readBody(event))
      return { data: { status: 'subscribed' } }
    },
  })
}

async function fillEmail(wrapper: VueWrapper, value: string): Promise<void> {
  await wrapper.find('input[name="email"]').setValue(value)
}

async function acceptConsent(wrapper: VueWrapper): Promise<void> {
  await wrapper.find('input[type="checkbox"]').setValue(true)
}

function statusText(wrapper: VueWrapper): string {
  return wrapper
    .findAll('p')
    .map((item) => item.text())
    .join(' | ')
}

describe('LayoutFooter — подписка на рассылку', () => {
  it('шлёт адрес и согласие в ручку Nitro', async () => {
    let received: unknown = null
    subscriptionEndpoint((body) => {
      received = body
    })

    const wrapper = await mountSuspended(LayoutFooter)

    await fillEmail(wrapper, 'anna@example.com')
    await acceptConsent(wrapper)
    await wrapper.find('form').trigger('submit')

    await vi.waitFor(() => {
      expect(statusText(wrapper)).toContain('Готово')
    })

    expect(received).toEqual({ consent: true, email: 'anna@example.com' })
  })

  it('без согласия не отправляет и просит согласие', async () => {
    let called = false
    subscriptionEndpoint(() => {
      called = true
    })

    const wrapper = await mountSuspended(LayoutFooter)

    await fillEmail(wrapper, 'anna@example.com')
    await wrapper.find('form').trigger('submit')

    await vi.waitFor(() => {
      expect(statusText(wrapper)).toContain('Нужно согласие')
    })

    expect(called).toBe(false)
  })

  it('некорректный адрес показывает ошибку под полем', async () => {
    let called = false
    subscriptionEndpoint(() => {
      called = true
    })

    const wrapper = await mountSuspended(LayoutFooter)

    await fillEmail(wrapper, 'anna@')
    await acceptConsent(wrapper)
    await wrapper.find('form').trigger('submit')

    await vi.waitFor(() => {
      expect(wrapper.text()).toContain('Некорректный email')
      expect(wrapper.find('input[name="email"]').attributes('aria-invalid')).toBe('true')
    })

    expect(called).toBe(false)
  })

  it('429 показывает просьбу повторить позже', async () => {
    registerEndpoint('/api/subscriptions', {
      method: 'POST',
      handler: () => {
        throw createError({ statusCode: 429, statusMessage: 'Too Many Attempts.' })
      },
    })

    const wrapper = await mountSuspended(LayoutFooter)

    await fillEmail(wrapper, 'anna@example.com')
    await acceptConsent(wrapper)
    await wrapper.find('form').trigger('submit')

    await vi.waitFor(() => {
      expect(statusText(wrapper)).toContain('Слишком много запросов')
    })
  })

  it('422 по email возвращает ошибку к полю', async () => {
    registerEndpoint('/api/subscriptions', {
      method: 'POST',
      handler: () => {
        throw createError({
          statusCode: 422,
          statusMessage: 'Subscription validation failed',
          data: {
            message: 'The email field must be a valid email address.',
            errors: { email: ['invalid'] },
          },
        })
      },
    })

    const wrapper = await mountSuspended(LayoutFooter)

    await fillEmail(wrapper, 'anna@example.com')
    await acceptConsent(wrapper)
    await wrapper.find('form').trigger('submit')

    await vi.waitFor(() => {
      expect(wrapper.text()).toContain('Некорректный email')
    })
  })

  it('422 по согласию просит согласие', async () => {
    registerEndpoint('/api/subscriptions', {
      method: 'POST',
      handler: () => {
        throw createError({
          statusCode: 422,
          statusMessage: 'Subscription validation failed',
          data: {
            message: 'The consent field must be accepted.',
            errors: { consent: ['accepted'] },
          },
        })
      },
    })

    const wrapper = await mountSuspended(LayoutFooter)

    await fillEmail(wrapper, 'anna@example.com')
    await acceptConsent(wrapper)
    await wrapper.find('form').trigger('submit')

    await vi.waitFor(() => {
      expect(statusText(wrapper)).toContain('Нужно согласие')
    })
  })
})
