import { afterEach, describe, expect, it, vi } from 'vitest'
import { createError, isError } from 'h3'
import type { MultipartPart } from '#shared/api/multipart'

/**
 * Ручка Nitro формы обратной связи: тело читает контракт (JSON или multipart), запрос идёт
 * в Laravel клиентом записи, наружу уходит статус без тела upstream — кроме 422 с ошибками полей.
 */

type FeedbackHandler = (event: unknown) => Promise<unknown>
type RecordedOptions = { method?: string; body?: unknown; timeout?: number }
type ThrownError = {
  statusCode?: number
  statusMessage?: string
  message?: string
  data?: unknown
}

const encoder = new TextEncoder()

const validBody = {
  consent: true,
  topic: 'general',
  name: 'Иван Иванов',
  phone: '+7 (499) 677-88-77',
  email: 'ivan@example.com',
  message: 'Здравствуйте',
}

/** Поле формы для multipart-ветки: `data` у h3 приходит буфером. */
function part(name: string, value: string): MultipartPart {
  return { name, data: encoder.encode(value) }
}

let requestedPath = ''
let requestedOptions: RecordedOptions | undefined
let body: unknown = validBody
let parts: MultipartPart[] | undefined
let upstream: () => Promise<unknown> = () => Promise.resolve({ data: { id: 154 } })

function sentFormData(): FormData {
  expect(requestedOptions?.body).toBeInstanceOf(FormData)

  return requestedOptions?.body as FormData
}

async function loadHandler(): Promise<FeedbackHandler> {
  vi.resetModules()
  requestedPath = ''
  requestedOptions = undefined
  body = validBody
  parts = undefined
  upstream = () => Promise.resolve({ data: { id: 154 } })

  vi.stubGlobal('defineEventHandler', (handler: unknown) => handler)
  vi.stubGlobal('createError', createError)
  vi.stubGlobal('isError', isError)
  vi.stubGlobal('readBody', () => Promise.resolve(body))
  /** У JSON `readMultipartFormData` отдаёт `undefined` — как настоящий h3. */
  vi.stubGlobal('readMultipartFormData', () => Promise.resolve(parts))
  vi.stubGlobal('apiWriteFetch', () => (path: string, options?: RecordedOptions) => {
    requestedPath = path
    requestedOptions = options
    return upstream()
  })

  const module = await import('../../server/api/forms/feedback.post')
  return module.default as FeedbackHandler
}

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('server/api/forms/feedback.post', () => {
  it('отправляет поля JSON-тела в Laravel телом FormData', async () => {
    const handler = await loadHandler()

    const response = await handler({})

    expect(requestedPath).toBe('/forms/feedback')
    expect(requestedOptions?.method).toBe('POST')
    expect(requestedOptions?.timeout).toBe(60_000)

    const data = sentFormData()
    expect(data.get('name')).toBe('Иван Иванов')
    expect(data.get('file')).toBeNull()
    expect(response).toEqual({ data: { id: 154 } })
  })

  it('передаёт файл из multipart в Laravel полем `file`', async () => {
    const handler = await loadHandler()

    parts = [
      part('consent', '1'),
      part('topic', 'general'),
      part('name', 'Иван Иванов'),
      part('phone', '+7 (499) 677-88-77'),
      part('email', 'ivan@example.com'),
      part('message', 'Здравствуйте'),
      {
        name: 'file',
        filename: 'dogovor.pdf',
        type: 'application/pdf',
        data: encoder.encode('%PDF-1.4'),
      },
    ]

    await handler({})

    const file = sentFormData().get('file')
    expect(file).toBeInstanceOf(Blob)
    expect((file as File).name).toBe('dogovor.pdf')
    expect((file as File).type).toBe('application/pdf')
  })

  it('передаёт заполненный хонейпот и не шлёт пустой', async () => {
    const handler = await loadHandler()

    body = { ...validBody, website_url: '' }
    await handler({})
    expect(sentFormData().get('website_url')).toBeNull()

    body = { ...validBody, website_url: 'http://spam' }
    await handler({})
    expect(sentFormData().get('website_url')).toBe('http://spam')
  })

  it('400 на битое multipart-тело, запрос в Laravel не уходит', async () => {
    const handler = await loadHandler()

    parts = [part('consent', '1'), part('topic', 'other')]
    const error = (await handler({}).catch((thrown: unknown) => thrown)) as ThrownError

    expect(error.statusCode).toBe(400)
    expect(error.statusMessage).toBe('Feedback topic is invalid')
    expect(requestedPath).toBe('')
  })

  it('422 отдаёт браузеру телом полей, а текст держит в message', async () => {
    const handler = await loadHandler()

    upstream = () =>
      Promise.reject({
        statusCode: 422,
        data: {
          message: 'Вы должны принять consent.',
          errors: { consent: ['Вы должны принять consent.'] },
        },
      })

    const error = (await handler({}).catch((thrown: unknown) => thrown)) as ThrownError

    expect(error.statusCode).toBe(422)
    expect(error.message).toBe('Feedback form validation failed')
    expect(error.statusMessage).toBeUndefined()
    expect(error.data).toEqual({
      message: 'Вы должны принять consent.',
      errors: { consent: ['Вы должны принять consent.'] },
    })
  })

  it('500 upstream не отдаёт наружу тело и подробности', async () => {
    const handler = await loadHandler()

    upstream = () =>
      Promise.reject({
        statusCode: 500,
        data: { message: 'SQLSTATE[HY000]: connection refused', trace: 'app/Http/...' },
      })

    const error = (await handler({}).catch((thrown: unknown) => thrown)) as ThrownError

    expect(error.statusCode).toBe(500)
    expect(error.statusMessage).toBe('Feedback form API request failed')
    expect(error.data).toBeUndefined()
  })

  it('битое тело — 400, запрос в Laravel не уходит', async () => {
    const handler = await loadHandler()

    body = { ...validBody, topic: 'unknown' }
    const error = (await handler({}).catch((thrown: unknown) => thrown)) as ThrownError

    expect(error.statusCode).toBe(400)
    expect(error.statusMessage).toBe('Feedback topic is invalid')
    expect(requestedPath).toBe('')
  })

  it('не подменяет h3-ошибку настройки upstream', async () => {
    const handler = await loadHandler()

    upstream = () =>
      Promise.reject(
        createError({ statusCode: 503, statusMessage: 'API upstream is not configured' }),
      )

    const error = (await handler({}).catch((thrown: unknown) => thrown)) as ThrownError

    expect(error.statusCode).toBe(503)
    expect(error.statusMessage).toBe('API upstream is not configured')
  })
})
