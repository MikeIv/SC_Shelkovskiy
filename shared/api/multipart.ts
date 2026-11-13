import type { FeedbackAttachment } from '#shared/types/forms'

/**
 * Разбор `multipart/form-data` в запись для контракта ручки.
 *
 * h3 отдаёт части плоским списком с буфером в `data`, а `readBody` multipart не разбирает
 * и вернул бы сырую строку тела. Модуль общий с серверными тестами, поэтому зависимостей нет.
 */

/** Часть multipart-тела: `data` у h3 — буфер. */
export type MultipartPart = {
  name?: string | undefined
  filename?: string | undefined
  type?: string | undefined
  data: Uint8Array
}

/** Части → запись: имена полей становятся ключами, файл — вложением. */
export function multipartToRecord(parts: readonly MultipartPart[]): Record<string, unknown> {
  const record: Record<string, unknown> = {}

  for (const part of parts) {
    const name = part.name

    if (!name) continue

    if (part.filename) {
      /** Пустая часть — браузер отправил поле без выбора: вложение необязательное, отбрасываем. */
      if (part.data.byteLength === 0) continue

      record[name] = toAttachment(part.filename, part.type ?? '', part.data)
      continue
    }

    record[name] = new TextDecoder().decode(part.data)
  }

  return record
}

function toAttachment(name: string, type: string, data: Uint8Array): FeedbackAttachment {
  return { name, type, size: data.byteLength, blob: new Blob([data], { type }) }
}
