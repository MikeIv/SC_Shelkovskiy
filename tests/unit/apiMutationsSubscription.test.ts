import { describe, expect, it } from 'vitest'
import { readSubscriptionPayload, subscriptionMutation } from '#shared/api/mutations'
import { ApiContractError } from '#shared/api/errors'
import type { ApiWriteOptions, ApiWriteRequest } from '#shared/api/request'
import type { SubscriptionPayload } from '#shared/types/forms'

/**
 * Подписка из футера: `POST /subscriptions`. Тело — JSON: у подписки нет вложения,
 * а 201 и 200 отличаются только тем, был ли адрес в базе, поэтому оба считаем успехом.
 */

const payload: SubscriptionPayload = {
  consent: true,
  email: 'anna@example.com',
}

describe('readSubscriptionPayload', () => {
  it('читает тело и не шлёт пустой хонейпот', () => {
    expect(readSubscriptionPayload({ ...payload, website_url: '' })).toEqual(payload)
    expect(readSubscriptionPayload({ ...payload, website_url: null })).toEqual(payload)
    expect(readSubscriptionPayload({ ...payload, website_url: 'http://spam' })).toEqual({
      ...payload,
      website_url: 'http://spam',
    })
  })

  it('отбивает мусор 400 до обращения к API', () => {
    const broken: unknown[] = [
      null,
      'subscribe',
      {},
      { email: 'anna@example.com' },
      { consent: true },
      { consent: 'yes', email: 'anna@example.com' },
      { consent: true, email: 42 },
      { consent: true, email: 'anna@example.com', website_url: 5 },
    ]

    for (const body of broken) {
      expect(() => readSubscriptionPayload(body)).toThrowError(ApiContractError)
    }
  })
})

describe('subscriptionMutation', () => {
  it('идёт POST на /subscriptions с JSON-телом', async () => {
    const calls: { path: string; options: ApiWriteOptions }[] = []
    const request: ApiWriteRequest = <Dto>(path: string, options: ApiWriteOptions) => {
      calls.push({ path, options })

      return Promise.resolve({ data: { status: 'subscribed' } }) as Promise<Dto>
    }

    const body = await subscriptionMutation.load(request, payload)

    expect(subscriptionMutation.route).toBe('/api/subscriptions')
    expect(subscriptionMutation.method).toBe('POST')
    expect(calls).toEqual([{ path: '/subscriptions', options: { method: 'POST', body: payload } }])
    expect(body).toEqual({ data: { status: 'subscribed' } })
  })
})
