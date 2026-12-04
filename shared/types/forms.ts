/** Тема обратной связи: `POST /forms/feedback`. */
export type FeedbackTopic = 'general' | 'lease' | 'ads' | 'press'

/**
 * Формы сайта (`feedback`, `lease`, `ads`) принимают вложение в поле `file` с одинаковыми
 * правилами: те же форматы и лимит 10 МБ.
 */
export const FORM_FILE_MAX_BYTES = 10 * 1024 * 1024

/** Разрешённые расширения: они же уходят в `accept` файлового инпута. */
export const FORM_FILE_EXTENSIONS: readonly string[] = [
  '.pdf',
  '.doc',
  '.docx',
  '.ppt',
  '.pptx',
  '.jpg',
  '.jpeg',
  '.png',
]

/** MIME тех же форматов: браузер отдаёт его не всегда, поэтому расширение проверяем тоже. */
const FORM_FILE_MIME_TYPES: readonly string[] = [
  'application/pdf',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.ms-powerpoint',
  'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  'image/jpeg',
  'image/png',
]

/** Вложение формы: `File` из браузера или файловая часть multipart из прокси. */
export type FormAttachment = {
  name: string
  type: string
  size: number
  blob: Blob
}

/** Что не так с вложением: `format` — тип не из списка, `size` — больше лимита. */
export type FormFileProblem = 'format' | 'size'

/** Успешный ответ форм: заявка сохраняется в админке. */
export type FormSubmitResult = {
  data: {
    id: number
  }
}

/** Тело `POST /api/v1/forms/feedback` (`multipart/form-data`). */
export type FeedbackFormPayload = {
  consent: boolean
  topic: FeedbackTopic
  name: string
  phone: string
  email: string
  message: string
  /** Необязательное вложение: уходит в поле `file`. */
  file?: FormAttachment
  /** Honeypot: заполненным уходит только спам-ботом, обычная отправка поле не шлёт. */
  website_url?: string
}

/** Торговый профиль заявки на аренду: те же значения, что в справочнике API. */
export type LeaseTradeProfile = 'shop' | 'cafe' | 'entertainment' | 'other'

export const LEASE_TRADE_PROFILES: readonly LeaseTradeProfile[] = [
  'shop',
  'cafe',
  'entertainment',
  'other',
] as const

export function isLeaseTradeProfile(value: string): value is LeaseTradeProfile {
  return (LEASE_TRADE_PROFILES as readonly string[]).includes(value)
}

/** Тело `POST /api/v1/forms/lease` (`multipart/form-data`). */
export type LeaseFormPayload = {
  consent: boolean
  name: string
  position: string
  phone: string
  email: string
  company: string
  website?: string
  address?: string
  stores_count?: string
  /** Профиль деятельности свободным текстом. */
  profile?: string
  trade_profile?: LeaseTradeProfile[]
  trademarks?: string
  shopping_centers?: string
  area_from?: number
  area_to?: number
  area_optimal?: number
  file?: FormAttachment
  website_url?: string
}

/** Тело `POST /api/v1/forms/ads` (`multipart/form-data`). */
export type AdsFormPayload = {
  consent: boolean
  name: string
  position: string
  phone: string
  email: string
  message: string
  file?: FormAttachment
  website_url?: string
}

/** Тело `POST /api/v1/subscriptions` (JSON: у подписки вложения нет). */
export type SubscriptionPayload = {
  consent: boolean
  email: string
  /** Honeypot: заполненным уходит только спам-ботом, обычная отправка поле не шлёт. */
  website_url?: string
}

/** Ответ подписки: 201 — новый адрес, 200 — адрес уже был в базе. */
export type SubscriptionResult = {
  data: {
    status: 'subscribed'
  }
}

export const FEEDBACK_TOPICS: readonly FeedbackTopic[] = [
  'general',
  'lease',
  'ads',
  'press',
] as const

export function isFeedbackTopic(value: string): value is FeedbackTopic {
  return (FEEDBACK_TOPICS as readonly string[]).includes(value)
}

/**
 * Проблема вложения по правилам API: `null` — файл допустим.
 *
 * Дублирует правила Laravel намеренно: бэкенд отдаёт их 422 только после полной загрузки
 * файла, а форме нужен текст ошибки сразу. Код проблемы вместо текста — потому что
 * контракт пишет ASCII в `statusMessage`, а UI — русский в разметку.
 */
export function formFileProblem(file: {
  name: string
  type: string
  size: number
}): FormFileProblem | null {
  const name = file.name.toLowerCase()
  const type = file.type.toLowerCase()
  const allowedByMime = type !== '' && FORM_FILE_MIME_TYPES.includes(type)
  const allowedByExtension = FORM_FILE_EXTENSIONS.some((extension) => name.endsWith(extension))

  if (!allowedByMime && !allowedByExtension) return 'format'
  if (file.size > FORM_FILE_MAX_BYTES) return 'size'

  return null
}

/** `File` из инпута → вложение контракта: `File` и есть `Blob` с именем. */
export function toFormAttachment(file: File): FormAttachment {
  return { name: file.name, type: file.type, size: file.size, blob: file }
}
