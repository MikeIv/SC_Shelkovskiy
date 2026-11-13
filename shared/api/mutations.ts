import type { ApiWriteMethod } from '#shared/types/api'
import type {
  AdsFormPayload,
  FeedbackFormPayload,
  FormAttachment,
  FormSubmitResult,
  LeaseFormPayload,
  LeaseTradeProfile,
  SubscriptionPayload,
  SubscriptionResult,
} from '#shared/types/forms'
import { formFileProblem, isFeedbackTopic, isLeaseTradeProfile } from '#shared/types/forms'
import { ApiContractError } from './errors'
import type { ApiWriteRequest } from './request'

/**
 * Контракты мутаций: путь, метод, чтение тела и разбор ответа.
 *
 * Как и `endpoints.ts`, модуль общий для обоих транспортов: серверную ручку Nitro
 * и клиент в прямом режиме исполняет один и тот же `load`, поэтому путь к Laravel
 * не дублируется в composables. Кэша и ключа у записи нет.
 *
 * Все формы уходят в Laravel `multipart/form-data`: так бэкенд принимает необязательное
 * вложение `file`, которого в JSON не передать.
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

/** Загрузка до 10 МБ не укладывается в общий таймаут запроса. */
const UPLOAD_TIMEOUT_MS = 60_000

// —— чтение тела ————————————————————————————————————————————————

function readText(value: unknown, message: string): string {
  if (typeof value !== 'string') throw new ApiContractError(400, message)

  return value
}

/** Необязательное поле: пустое значение в тело не попадает. */
function readOptionalText(value: unknown, message: string): string | undefined {
  if (value === undefined || value === null) return undefined

  const text = readText(value, message).trim()

  return text === '' ? undefined : text
}

/**
 * Согласие в multipart приходит строкой (`'1'`/`'0'`), поэтому принимаем оба вида:
 * JSON-ветку прокси и FormData от браузера читает одна и та же проверка.
 */
function readConsent(value: unknown, label: string): boolean {
  if (value === true) return true
  if (value === false) return false
  if (value === '1' || value === 'true' || value === 'on') return true
  if (value === '0' || value === 'false' || value === '') return false

  throw new ApiContractError(400, `${label} consent is invalid`)
}

/** Хонейпот: `null` и пустую строку считаем незаполненным — так шлёт клиент прошлой версии. */
function readHoneypot(value: unknown, label: string): string | undefined {
  if (value === undefined || value === null || value === '') return undefined
  if (typeof value !== 'string') throw new ApiContractError(400, `${label} honeypot is invalid`)

  return value
}

/**
 * Вложение из записи контракта: форма шлёт `File`, прокси собирает его из части multipart,
 * поэтому проверяем поля, а не класс. `Blob` опознаёт байты и заодно принимает `File`.
 */
function readAttachment(value: unknown, label: string): FormAttachment | undefined {
  if (value === undefined || value === null) return undefined
  if (typeof value !== 'object') throw new ApiContractError(400, `${label} file is invalid`)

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
    throw new ApiContractError(400, `${label} file is invalid`)
  }

  const problem = formFileProblem({ name, type, size })

  if (problem === 'format') throw new ApiContractError(400, `${label} file type is invalid`)
  if (problem === 'size') throw new ApiContractError(400, `${label} file is too large`)

  return { name, type, size, blob }
}

/** Площади приходят строками (multipart) или числами (JSON) — приводим к числу. */
function readOptionalNumber(value: unknown, message: string): number | undefined {
  if (value === undefined || value === null || value === '') return undefined

  const parsed =
    typeof value === 'number' ? value : typeof value === 'string' ? Number(value) : Number.NaN

  if (!Number.isFinite(parsed) || parsed < 0) throw new ApiContractError(400, message)

  return parsed
}

/** `trade_profile` в multipart приходит массивом частей `trade_profile[]`. */
function readTradeProfiles(value: unknown): LeaseTradeProfile[] | undefined {
  if (value === undefined || value === null) return undefined

  const list = Array.isArray(value) ? value : [value]
  const profiles: LeaseTradeProfile[] = []

  for (const item of list) {
    if (typeof item !== 'string' || !isLeaseTradeProfile(item)) {
      throw new ApiContractError(400, 'Lease trade profile is invalid')
    }

    profiles.push(item)
  }

  return profiles.length > 0 ? profiles : undefined
}

function readObject(input: unknown, message: string): Record<string, unknown> {
  if (typeof input !== 'object' || input === null) throw new ApiContractError(400, message)

  return input as Record<string, unknown>
}

// —— сборка тела ————————————————————————————————————————————————

/** Пустые необязательные поля не отправляем: правила API допускают их отсутствие. */
function setIfFilled(data: FormData, name: string, value: string | undefined): void {
  const text = value?.trim()

  if (text) data.set(name, text)
}

function setNumber(data: FormData, name: string, value: number | undefined): void {
  if (value !== undefined) data.set(name, String(value))
}

function setAttachment(data: FormData, file: FormAttachment | undefined): void {
  if (file) data.set('file', file.blob, file.name)
}

// —— обратная связь ————————————————————————————————————————————

/** Тело формы: мусор отбивается 400, чтобы запрос не уходил в API (правила полей — на Laravel). */
export function readFeedbackPayload(input: unknown): FeedbackFormPayload {
  const body = readObject(input, 'Feedback payload is invalid')
  const topic = body.topic

  if (typeof topic !== 'string' || !isFeedbackTopic(topic)) {
    throw new ApiContractError(400, 'Feedback topic is invalid')
  }

  const file = readAttachment(body.file, 'Feedback')
  const honeypot = readHoneypot(body.website_url, 'Feedback')

  return {
    consent: readConsent(body.consent, 'Feedback'),
    topic,
    name: readText(body.name, 'Feedback name is invalid'),
    phone: readText(body.phone, 'Feedback phone is invalid'),
    email: readText(body.email, 'Feedback email is invalid'),
    message: readText(body.message, 'Feedback message is invalid'),
    ...(file ? { file } : {}),
    ...(honeypot ? { website_url: honeypot } : {}),
  }
}

function feedbackBody(payload: FeedbackFormPayload): FormData {
  const data = new FormData()

  data.set('consent', payload.consent ? '1' : '0')
  data.set('topic', payload.topic)
  data.set('name', payload.name)
  data.set('phone', payload.phone)
  data.set('email', payload.email)
  data.set('message', payload.message)
  setIfFilled(data, 'website_url', payload.website_url)
  setAttachment(data, payload.file)

  return data
}

/**
 * Форма «Написать нам»: `POST /api/v1/forms/feedback`.
 *
 * Ответ формой не проверяем: заявку Laravel уже принял, и падение на незнакомом теле
 * показало бы пользователю ошибку при успешной отправке. `FormSubmitResult` описывает
 * контракт ответа для того, кому поле понадобится.
 */
export const feedbackMutation: ApiMutation<FeedbackFormPayload, FormSubmitResult> = {
  route: '/api/forms/feedback',
  method: 'POST',
  label: 'Feedback form',
  payload: readFeedbackPayload,
  body: feedbackBody,
  timeoutMs: UPLOAD_TIMEOUT_MS,
  load: (request, payload) =>
    request<FormSubmitResult>('/forms/feedback', {
      method: 'POST',
      body: feedbackBody(payload),
      timeout: UPLOAD_TIMEOUT_MS,
    }),
}

// —— заявка на аренду ——————————————————————————————————————————

export function readLeasePayload(input: unknown): LeaseFormPayload {
  const body = readObject(input, 'Lease payload is invalid')
  const file = readAttachment(body.file, 'Lease')
  const honeypot = readHoneypot(body.website_url, 'Lease')
  const tradeProfile = readTradeProfiles(body.trade_profile)
  const website = readOptionalText(body.website, 'Lease website is invalid')
  const address = readOptionalText(body.address, 'Lease address is invalid')
  const storesCount = readOptionalText(body.stores_count, 'Lease stores count is invalid')
  const profile = readOptionalText(body.profile, 'Lease profile is invalid')
  const trademarks = readOptionalText(body.trademarks, 'Lease trademarks is invalid')
  const shoppingCenters = readOptionalText(
    body.shopping_centers,
    'Lease shopping centers is invalid',
  )
  const areaFrom = readOptionalNumber(body.area_from, 'Lease area from is invalid')
  const areaTo = readOptionalNumber(body.area_to, 'Lease area to is invalid')
  const areaOptimal = readOptionalNumber(body.area_optimal, 'Lease area optimal is invalid')

  return {
    consent: readConsent(body.consent, 'Lease'),
    name: readText(body.name, 'Lease name is invalid'),
    position: readText(body.position, 'Lease position is invalid'),
    phone: readText(body.phone, 'Lease phone is invalid'),
    email: readText(body.email, 'Lease email is invalid'),
    company: readText(body.company, 'Lease company is invalid'),
    ...(website ? { website } : {}),
    ...(address ? { address } : {}),
    ...(storesCount ? { stores_count: storesCount } : {}),
    ...(profile ? { profile } : {}),
    ...(trademarks ? { trademarks } : {}),
    ...(shoppingCenters ? { shopping_centers: shoppingCenters } : {}),
    ...(areaFrom === undefined ? {} : { area_from: areaFrom }),
    ...(areaTo === undefined ? {} : { area_to: areaTo }),
    ...(areaOptimal === undefined ? {} : { area_optimal: areaOptimal }),
    ...(tradeProfile ? { trade_profile: tradeProfile } : {}),
    ...(file ? { file } : {}),
    ...(honeypot ? { website_url: honeypot } : {}),
  }
}

function leaseBody(payload: LeaseFormPayload): FormData {
  const data = new FormData()

  data.set('consent', payload.consent ? '1' : '0')
  data.set('name', payload.name)
  data.set('position', payload.position)
  data.set('phone', payload.phone)
  data.set('email', payload.email)
  data.set('company', payload.company)

  setIfFilled(data, 'website', payload.website)
  setIfFilled(data, 'address', payload.address)
  setIfFilled(data, 'stores_count', payload.stores_count)
  setIfFilled(data, 'profile', payload.profile)
  setIfFilled(data, 'trademarks', payload.trademarks)
  setIfFilled(data, 'shopping_centers', payload.shopping_centers)
  setNumber(data, 'area_from', payload.area_from)
  setNumber(data, 'area_to', payload.area_to)
  setNumber(data, 'area_optimal', payload.area_optimal)
  setIfFilled(data, 'website_url', payload.website_url)
  setAttachment(data, payload.file)

  /** Список уходит повтором имени: Laravel читает `trade_profile[]` как массив. */
  for (const profile of payload.trade_profile ?? []) data.append('trade_profile[]', profile)

  return data
}

/** Заявка на аренду: `POST /api/v1/forms/lease`. */
export const leaseMutation: ApiMutation<LeaseFormPayload, FormSubmitResult> = {
  route: '/api/forms/lease',
  method: 'POST',
  label: 'Lease form',
  payload: readLeasePayload,
  body: leaseBody,
  timeoutMs: UPLOAD_TIMEOUT_MS,
  load: (request, payload) =>
    request<FormSubmitResult>('/forms/lease', {
      method: 'POST',
      body: leaseBody(payload),
      timeout: UPLOAD_TIMEOUT_MS,
    }),
}

// —— заявка на рекламу ——————————————————————————————————————————

export function readAdsPayload(input: unknown): AdsFormPayload {
  const body = readObject(input, 'Ads payload is invalid')
  const file = readAttachment(body.file, 'Ads')
  const honeypot = readHoneypot(body.website_url, 'Ads')

  return {
    consent: readConsent(body.consent, 'Ads'),
    name: readText(body.name, 'Ads name is invalid'),
    position: readText(body.position, 'Ads position is invalid'),
    phone: readText(body.phone, 'Ads phone is invalid'),
    email: readText(body.email, 'Ads email is invalid'),
    message: readText(body.message, 'Ads message is invalid'),
    ...(file ? { file } : {}),
    ...(honeypot ? { website_url: honeypot } : {}),
  }
}

function adsBody(payload: AdsFormPayload): FormData {
  const data = new FormData()

  data.set('consent', payload.consent ? '1' : '0')
  data.set('name', payload.name)
  data.set('position', payload.position)
  data.set('phone', payload.phone)
  data.set('email', payload.email)
  data.set('message', payload.message)
  setIfFilled(data, 'website_url', payload.website_url)
  setAttachment(data, payload.file)

  return data
}

/** Заявка на рекламу: `POST /api/v1/forms/ads`. */
export const adsMutation: ApiMutation<AdsFormPayload, FormSubmitResult> = {
  route: '/api/forms/ads',
  method: 'POST',
  label: 'Ads form',
  payload: readAdsPayload,
  body: adsBody,
  timeoutMs: UPLOAD_TIMEOUT_MS,
  load: (request, payload) =>
    request<FormSubmitResult>('/forms/ads', {
      method: 'POST',
      body: adsBody(payload),
      timeout: UPLOAD_TIMEOUT_MS,
    }),
}

// —— подписка на рассылку ————————————————————————————————————————

export function readSubscriptionPayload(input: unknown): SubscriptionPayload {
  const body = readObject(input, 'Subscription payload is invalid')
  const honeypot = readHoneypot(body.website_url, 'Subscription')

  return {
    consent: readConsent(body.consent, 'Subscription'),
    email: readText(body.email, 'Subscription email is invalid'),
    ...(honeypot ? { website_url: honeypot } : {}),
  }
}

/**
 * Подписка из футера: `POST /api/v1/subscriptions`.
 *
 * Тело — JSON: вложения у подписки нет. Формат адреса проверяет Laravel (422 по `email`),
 * а 201 и 200 отличаются только тем, был ли адрес в базе, поэтому оба считаем успехом.
 */
export const subscriptionMutation: ApiMutation<SubscriptionPayload, SubscriptionResult> = {
  route: '/api/subscriptions',
  method: 'POST',
  label: 'Subscription',
  payload: readSubscriptionPayload,
  load: (request, payload) =>
    request<SubscriptionResult>('/subscriptions', { method: 'POST', body: payload }),
}
