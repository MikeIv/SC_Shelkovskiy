import { afterEach, describe, expect, it, vi } from 'vitest'
import { createError, isError } from 'h3'
import type { MultipartPart } from '#shared/api/multipart'

/**
 * Ручки заявок арендатора: `server/api/forms/lease.post.ts` и `ads.post.ts` — тонкие обёртки
 * над общим прокси, поэтому проверяем главное: путь к Laravel, тело multipart и отказ 400
 * на битом теле без запроса к API.
 */

type Handler = (event: unknown) => Promise<unknown>
type RecordedOptions = { method?: string; body?: unknown; timeout?: number }
type ThrownError = { statusCode?: number; statusMessage?: string }

const encoder = new TextEncoder()

function part(name: string, value: string): MultipartPart {
  return { name, data: encoder.encode(value) }
}

const leaseParts: MultipartPart[] = [
  part('consent', '1'),
  part('name', 'Иван Петров'),
  part('position', 'Директор'),
  part('phone', '+7 (999) 123-45-67'),
  part('email', 'ivan@example.com'),
  part('company', 'ООО «Ромашка»'),
  { name: 'trade_profile[]', data: encoder.encode('cafe') },
]

const adsParts: MultipartPart[] = [
  part('consent', '1'),
  part('name', 'Анна'),
  part('position', 'Маркетолог'),
  part('phone', '+7 (999) 123-45-67'),
  part('email', 'anna@example.com'),
  part('message', 'Хотим промостойку'),
]

let requestedPath = ''
let requestedOptions: RecordedOptions | undefined
let parts: MultipartPart[] = []
let upstream: () => Promise<unknown> = () => Promise.resolve({ data: { id: 154 } })

function stubGlobals(): void {
  requestedPath = ''
  requestedOptions = undefined
  upstream = () => Promise.resolve({ data: { id: 154 } })

  vi.stubGlobal('defineEventHandler', (handler: unknown) => handler)
  vi.stubGlobal('createError', createError)
  vi.stubGlobal('isError', isError)
  vi.stubGlobal('readMultipartFormData', () => Promise.resolve(parts))
  vi.stubGlobal('apiWriteFetch', () => (path: string, options?: RecordedOptions) => {
    requestedPath = path
    requestedOptions = options
    return upstream()
  })
}

async function loadLease(): Promise<Handler> {
  vi.resetModules()
  parts = leaseParts
  stubGlobals()

  const module = await import('../../server/api/forms/lease.post')
  return module.default as Handler
}

async function loadAds(): Promise<Handler> {
  vi.resetModules()
  parts = adsParts
  stubGlobals()

  const module = await import('../../server/api/forms/ads.post')
  return module.default as Handler
}

function sentFormData(): FormData {
  expect(requestedOptions?.body).toBeInstanceOf(FormData)

  return requestedOptions?.body as FormData
}

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('server/api/forms/lease.post', () => {
  it('отправляет multipart-тело в Laravel', async () => {
    const handler = await loadLease()

    const response = await handler({})

    expect(requestedPath).toBe('/forms/lease')
    expect(requestedOptions?.method).toBe('POST')
    expect(requestedOptions?.timeout).toBe(60_000)

    const data = sentFormData()
    expect(data.get('name')).toBe('Иван Петров')
    expect(data.get('company')).toBe('ООО «Ромашка»')
    expect(data.getAll('trade_profile[]')).toEqual(['cafe'])
    expect(response).toEqual({ data: { id: 154 } })
  })

  it('400 без обязательного поля, запрос в Laravel не уходит', async () => {
    const handler = await loadLease()
    parts = leaseParts.filter((item) => item.name !== 'company')

    const error = (await handler({}).catch((thrown: unknown) => thrown)) as ThrownError

    expect(error.statusCode).toBe(400)
    expect(error.statusMessage).toBe('Lease company is invalid')
    expect(requestedPath).toBe('')
  })
})

describe('server/api/forms/ads.post', () => {
  it('отправляет multipart-тело в Laravel', async () => {
    const handler = await loadAds()

    await handler({})

    expect(requestedPath).toBe('/forms/ads')
    expect(sentFormData().get('message')).toBe('Хотим промостойку')
  })
})
