/** Тема обратной связи: `POST /forms/feedback`. */
export type FeedbackTopic = 'general' | 'lease' | 'ads' | 'press'

/** Предел вложения — правило Laravel `max:10240`. */
export const FEEDBACK_FILE_MAX_BYTES = 10 * 1024 * 1024

/** Разрешённые расширения: они же уходят в `accept` файлового инпута. */
export const FEEDBACK_FILE_EXTENSIONS: readonly string[] = [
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
const FEEDBACK_FILE_MIME_TYPES: readonly string[] = [
  'application/pdf',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.ms-powerpoint',
  'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  'image/jpeg',
  'image/png',
]

/** Вложение формы: `File` из браузера или файловая часть multipart из прокси. */
export type FeedbackAttachment = {
  name: string
  type: string
  size: number
  blob: Blob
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
  file?: FeedbackAttachment
  /** Honeypot: заполненным уходит только спам-ботом, обычная отправка поле не шлёт. */
  website_url?: string
}

/** Что не так с вложением: `format` — тип не из списка, `size` — больше лимита. */
export type FeedbackFileProblem = 'format' | 'size'

/** Успешный ответ формы обратной связи. */
export type FeedbackFormResult = {
  data: {
    id: number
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
export function feedbackFileProblem(file: {
  name: string
  type: string
  size: number
}): FeedbackFileProblem | null {
  const name = file.name.toLowerCase()
  const type = file.type.toLowerCase()
  const allowedByMime = type !== '' && FEEDBACK_FILE_MIME_TYPES.includes(type)
  const allowedByExtension = FEEDBACK_FILE_EXTENSIONS.some((extension) => name.endsWith(extension))

  if (!allowedByMime && !allowedByExtension) return 'format'
  if (file.size > FEEDBACK_FILE_MAX_BYTES) return 'size'

  return null
}
