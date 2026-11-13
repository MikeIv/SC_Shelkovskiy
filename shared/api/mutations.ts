import type { ApiWriteMethod } from '#shared/types/api'
import type {
  FeedbackAttachment,
  FeedbackFormPayload,
  FeedbackFormResult,
} from '#shared/types/forms'
import { feedbackFileProblem, isFeedbackTopic } from '#shared/types/forms'
import { ApiContractError } from './errors'
import type { ApiWriteRequest } from './request'

/**
 * Контракты мутаций: путь, метод, чтение тела и разбор ответа.
 *
 * Как и `endpoints.ts`, модуль общий для обоих транспортов: серверную ручку Nitro
 * и клиент в прямом режиме исполняет один и тот же `load`, поэтому путь к Laravel
 * не дублируется в composables. Кэша и ключа у записи нет.
 */

/** Контракт мутации: вход проверяется до обращения к API. */
export type ApiMutation<Payload, Data> = {
  /** Путь same-origin ручки Nitro (`/api/...`). */
  route: string
  /** HTTP-метод записи. */
  method: ApiWriteMethod
  /** Подпись ручки в текстах ошибок. */
  label: string
  /** Тело от вызывающего кода: на сервере это `readBody`, поэтому вход — `unknown`. */
  payload: (input: unknown) => Payload
  /** Тело для транспорта: нужно форме с файлом, где JSON не передать. По умолчанию сам payload. */
  body?: (payload: Payload) => unknown
  /** Таймаут запроса, если он отличается от транспортного (загрузка файла). */
  timeoutMs?: number
  /** Запрос к Laravel, проверка формы ответа и маппинг. */
  load: (request: ApiWriteRequest, payload: Payload) => Promise<Data>
}

function readText(value: unknown, message: string): string {
  if (typeof value !== 'string') throw new ApiContractError(400, message)

  return value
}

/**
 * Согласие в multipart приходит строкой (`'1'`/`'0'`), поэтому принимаем оба вида:
 * JSON-ветку прокси и FormData от браузера читает одна и та же проверка.
 */
function readConsent(value: unknown): boolean {
  if (value === true) return true
  if (value === false) return false
  if (value === '1' || value === 'true' || value === 'on') return true
  if (value === '0' || value === 'false' || value === '') return false

  throw new ApiContractError(400, 'Feedback consent is invalid')
}

/**
 * Вложение из записи контракта: форма шлёт `File`, прокси собирает его из части multipart,
 * поэтому проверяем поля, а не класс. `Blob` опознаёт байты и заодно принимает `File`.
 */
function readAttachment(value: unknown): FeedbackAttachment | undefined {
  if (value === undefined || value === null) return undefined
  if (typeof value !== 'object') throw new ApiContractError(400, 'Feedback file is invalid')

  const record = value as Record<string, unknown>
  const { name, type, size, blob } = record

  if (
    typeof name !== 'string' ||
    name === '' ||
    typeof type !== 'string' ||
    typeof size !== 'number' ||
    !Number.isFinite(size) ||
    size < 0 ||
    !(blob instanceof Blob)
  ) {
    throw new ApiContractError(400, 'Feedback file is invalid')
  }

  const problem = feedbackFileProblem({ name, type, size })

  if (problem === 'format') throw new ApiContractError(400, 'Feedback file type is invalid')
  if (problem === 'size') throw new ApiContractError(400, 'Feedback file is too large')

  return { name, type, size, blob }
}

/** Тело формы: мусор отбивается 400, чтобы запрос не уходил в API (правила полей — на Laravel). */
export function readFeedbackPayload(input: unknown): FeedbackFormPayload {
  if (typeof input !== 'object' || input === null) {
    throw new ApiContractError(400, 'Feedback payload is invalid')
  }

  const body = input as Record<string, unknown>
  const topic = body.topic
  const website = body.website_url
  /** Хонейпот: `null` и пустую строку считаем незаполненным — так шлёт клиент прошлой версии. */
  const honeypot = typeof website === 'string' ? website : ''

  if (typeof topic !== 'string' || !isFeedbackTopic(topic)) {
    throw new ApiContractError(400, 'Feedback topic is invalid')
  }

  if (website !== undefined && website !== null && typeof website !== 'string') {
    throw new ApiContractError(400, 'Feedback honeypot is invalid')
  }

  const file = readAttachment(body.file)

  return {
    consent: readConsent(body.consent),
    topic,
    name: readText(body.name, 'Feedback name is invalid'),
    phone: readText(body.phone, 'Feedback phone is invalid'),
    email: readText(body.email, 'Feedback email is invalid'),
    message: readText(body.message, 'Feedback message is invalid'),
    ...(file ? { file } : {}),
    ...(honeypot ? { website_url: honeypot } : {}),
  }
}

/** Загрузка до 10 МБ не укладывается в общий таймаут запроса. */
const FEEDBACK_TIMEOUT_MS = 60_000

/**
 * Тело `multipart/form-data` для Laravel: вложение в JSON не передать, поэтому форма уходит
 * частями всегда — так её принимает и бэкенд, и тот же вид у старого сайта.
 */
function feedbackBody(payload: FeedbackFormPayload): FormData {
  const data = new FormData()

  data.set('consent', payload.consent ? '1' : '0')
  data.set('topic', payload.topic)
  data.set('name', payload.name)
  data.set('phone', payload.phone)
  data.set('email', payload.email)
  data.set('message', payload.message)

  if (payload.website_url) data.set('website_url', payload.website_url)
  if (payload.file) data.set('file', payload.file.blob, payload.file.name)

  return data
}

/**
 * Форма «Написать нам»: `POST /api/v1/forms/feedback`.
 *
 * Ответ формой не проверяем: заявку Laravel уже принял, и падение на незнакомом теле
 * показало бы пользователю ошибку при успешной отправке. `FeedbackFormResult` описывает
 * контракт ответа для того, кому поле понадобится.
 */
export const feedbackMutation: ApiMutation<FeedbackFormPayload, FeedbackFormResult> = {
  route: '/api/forms/feedback',
  method: 'POST',
  label: 'Feedback form',
  payload: readFeedbackPayload,
  body: feedbackBody,
  timeoutMs: FEEDBACK_TIMEOUT_MS,
  load: (request, payload) =>
    request<FeedbackFormResult>('/forms/feedback', {
      method: 'POST',
      body: feedbackBody(payload),
      timeout: FEEDBACK_TIMEOUT_MS,
    }),
}
