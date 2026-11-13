import { describe, expect, it } from 'vitest'
import type { ApiWriteOptions, ApiWriteRequest } from '#shared/api/request'
import { feedbackMutation, readFeedbackPayload } from '#shared/api/mutations'
import { ApiContractError } from '#shared/api/errors'
import type { FeedbackAttachment, FeedbackFormPayload } from '#shared/types/forms'
import { FEEDBACK_FILE_MAX_BYTES } from '#shared/types/forms'

/**
 * Контракт мутации — общий код серверной ручки Nitro и клиента в прямом режиме,
 * поэтому проверяем чтение тела, тело транспорта, путь у Laravel и метод запроса.
 */

type RecordedRequest = { path: string; options: ApiWriteOptions }

function fakeRequest(resolve: (path: string) => unknown): {
  request: ApiWriteRequest
  calls: RecordedRequest[]
} {
  const calls: RecordedRequest[] = []
  const request: ApiWriteRequest = <Dto>(path: string, options: ApiWriteOptions) => {
    calls.push({ path, options })
    return Promise.resolve(resolve(path)) as Promise<Dto>
  }

  return { request, calls }
}

function attachment(name: string, type: string, content = 'probe'): FeedbackAttachment {
  const blob = new Blob([content], { type })

  return { name, type, size: blob.size, blob }
}

const payload: FeedbackFormPayload = {
  consent: true,
  topic: 'general',
  name: 'Иван Иванов',
  phone: '+7 (499) 677-88-77',
  email: 'ivan@example.com',
  message: 'Здравствуйте',
}

describe('readFeedbackPayload', () => {
  it('принимает тело формы и не тащит лишние поля', () => {
    expect(readFeedbackPayload({ ...payload, unknown: 'x' })).toEqual(payload)
  })

  it('пропускает заполненный хонейпот и не шлёт пустой', () => {
    expect(readFeedbackPayload({ ...payload, website_url: '' })).toEqual(payload)
    expect(readFeedbackPayload({ ...payload, website_url: null })).toEqual(payload)
    expect(readFeedbackPayload({ ...payload, website_url: 'http://spam' })).toEqual({
      ...payload,
      website_url: 'http://spam',
    })
  })

  it('читает multipart-тело: строки полей, согласие строкой и вложение', () => {
    const file = attachment('dogovor.pdf', 'application/pdf')

    const body = readFeedbackPayload({
      consent: '1',
      topic: 'lease',
      name: 'Иван Иванов',
      phone: '+7 (499) 677-88-77',
      email: 'ivan@example.com',
      message: 'Здравствуйте',
      website_url: '',
      file,
    })

    expect(body).toEqual({ ...payload, topic: 'lease', file })
  })

  it('отбивает мусор 400 до обращения к API', () => {
    const broken: unknown[] = [
      null,
      'feedback',
      {},
      { ...payload, topic: 'other' },
      { ...payload, consent: 'yes' },
      { ...payload, email: 42 },
      { ...payload, website_url: 5 },
      { ...payload, file: 'dogovor.pdf' },
      { ...payload, file: { ...attachment('dogovor.pdf', 'application/pdf'), blob: 'bytes' } },
      { ...payload, file: { ...attachment('virus.exe', 'application/x-msdownload') } },
      {
        ...payload,
        file: {
          ...attachment('dogovor.pdf', 'application/pdf'),
          size: FEEDBACK_FILE_MAX_BYTES + 1,
        },
      },
    ]

    for (const body of broken) {
      expect(() => readFeedbackPayload(body)).toThrowError(ApiContractError)
    }
  })
})

describe('feedbackMutation', () => {
  it('шлёт multipart в Laravel, сохраняя таймаут загрузки', async () => {
    const { request, calls } = fakeRequest(() => ({ data: { id: 154 } }))

    const file = attachment('dogovor.pdf', 'application/pdf')
    const body = await feedbackMutation.load(request, { ...payload, file })

    expect(feedbackMutation.route).toBe('/api/forms/feedback')
    expect(feedbackMutation.method).toBe('POST')
    expect(feedbackMutation.timeoutMs).toBe(60_000)
    expect(body).toEqual({ data: { id: 154 } })
    expect(calls).toHaveLength(1)

    const [call] = calls
    expect(call?.path).toBe('/forms/feedback')
    expect(call?.options.method).toBe('POST')
    expect(call?.options.timeout).toBe(60_000)

    const data = call?.options.body
    expect(data).toBeInstanceOf(FormData)
    expect((data as FormData).get('name')).toBe('Иван Иванов')
    expect((data as FormData).get('file')).toBeInstanceOf(Blob)
    expect(((data as FormData).get('file') as File).name).toBe('dogovor.pdf')
  })

  it('собирает тело формы без файла тем же FormData', () => {
    const data = feedbackMutation.body?.({
      ...payload,
      website_url: 'http://spam',
    }) as FormData

    expect(data.get('consent')).toBe('1')
    expect(data.get('topic')).toBe('general')
    expect(data.get('name')).toBe('Иван Иванов')
    expect(data.get('phone')).toBe('+7 (499) 677-88-77')
    expect(data.get('email')).toBe('ivan@example.com')
    expect(data.get('message')).toBe('Здравствуйте')
    expect(data.get('website_url')).toBe('http://spam')
    expect(data.get('file')).toBeNull()
  })

  it('не шлёт пустой хонейпот и согласие кодирует единицей', () => {
    const data = feedbackMutation.body?.(payload) as FormData

    expect(data.get('website_url')).toBeNull()
    expect([...data.keys()]).toEqual(['consent', 'topic', 'name', 'phone', 'email', 'message'])
  })

  it('читает тело той же проверкой, что и серверная ручка', () => {
    expect(feedbackMutation.payload({ ...payload, website_url: 'http://spam' })).toEqual({
      ...payload,
      website_url: 'http://spam',
    })
  })
})
