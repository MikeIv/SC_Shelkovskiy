import { afterEach, describe, expect, it, vi } from 'vitest'
import { createError, isError } from 'h3'

/**
 * Ручка Nitro подписки: `server/api/subscriptions.post.ts` — тот же прокси, что у форм,
 * но тело JSON. Проверяем путь к Laravel, тело запроса и отказ 400 на битом теле.
 */

type SubscriptionHandler = (event: unknown) => Promise<unknown>
type RecordedOptions = { method?: string; body?: unknown }
type ThrownError = { statusCode?: number; statusMessage?: string }

const validBody = { consent: true, email: 'anna@example.com' }

let requestedPath = ''
let requestedOptions: RecordedOptions | undefined
let body: unknown = validBody
let upstream: () => Promise<unknown> = () => Promise.resolve({ data: { status: 'subscribed' } })

async function loadHandler(): Promise<SubscriptionHandler> {
  vi.resetModules()
  requestedPath = ''
  requestedOptions = undefined
  body = validBody
  upstream = () => Promise.resolve({ data: { status: 'subscribed' } })

  vi.stubGlobal('defineEventHandler', (handler: unknown) => handler)
  vi.stubGlobal('createError', createError)
  vi.stubGlobal('isError', isError)
  vi.stubGlobal('readBody', () => Promise.resolve(body))
  /** У JSON `readMultipartFormData` отдаёт `undefined` — как настоящий h3. */
  vi.stubGlobal('readMultipartFormData', () => Promise.resolve(undefined))
  vi.stubGlobal('apiWriteFetch', () => (path: string, options?: RecordedOptions) => {
    requestedPath = path
    requestedOptions = options
    return upstream()
  })

  const module = await import('../../server/api/subscriptions.post')
  return module.default as SubscriptionHandler
}

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('server/api/subscriptions.post', () => {
  it('отправляет JSON-тело в Laravel и отдаёт ответ ручки', async () => {
    const handler = await loadHandler()

    const response = await handler({})

    expect(requestedPath).toBe('/subscriptions')
    expect(requestedOptions).toEqual({ method: 'POST', body: validBody })
    expect(response).toEqual({ data: { status: 'subscribed' } })
  })

  it('битое тело — 400, запрос в Laravel не уходит', async () => {
    const handler = await loadHandler()
    body = { ...validBody, email: 42 }

    const error = (await handler({}).catch((thrown: unknown) => thrown)) as ThrownError

    expect(error.statusCode).toBe(400)
    expect(error.statusMessage).toBe('Subscription email is invalid')
    expect(requestedPath).toBe('')
  })

  it('422 отдаёт браузеру телом полей', async () => {
    const handler = await loadHandler()
    upstream = () =>
      Promise.reject({
        statusCode: 422,
        data: { message: 'Значение поля email адрес должно быть действительным.', errors: {} },
      })

    const error = (await handler({}).catch((thrown: unknown) => thrown)) as ThrownError & {
      data?: unknown
    }

    expect(error.statusCode).toBe(422)
    expect(error.data).toEqual({
      message: 'Значение поля email адрес должно быть действительным.',
      errors: {},
    })
  })
})
