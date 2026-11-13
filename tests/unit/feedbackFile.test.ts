import { describe, expect, it } from 'vitest'
import { FEEDBACK_FILE_MAX_BYTES, feedbackFileProblem } from '#shared/types/forms'

/**
 * Правила вложения повторяют Laravel (`mimes:pdf,doc,docx,ppt,pptx,jpg,jpeg,png|max:10240`):
 * форма показывает текст ошибки до отправки, поэтому проверка живёт на клиенте.
 */

const pdf = { name: 'dogovor.pdf', type: 'application/pdf', size: 1024 }

describe('feedbackFileProblem', () => {
  it('пропускает разрешённые форматы в пределах лимита', () => {
    expect(feedbackFileProblem(pdf)).toBeNull()
    expect(
      feedbackFileProblem({ name: 'схема.JPG', type: 'image/jpeg', size: FEEDBACK_FILE_MAX_BYTES }),
    ).toBeNull()
    /** Браузер отдаёт MIME не всегда: расширения достаточно. */
    expect(feedbackFileProblem({ name: 'photo.jpeg', type: '', size: 1 })).toBeNull()
    /** И наоборот: расширение потеряно, но MIME известен. */
    expect(feedbackFileProblem({ name: 'scan', type: 'image/png', size: 1 })).toBeNull()
  })

  it('отбивает формат не из списка', () => {
    expect(feedbackFileProblem({ name: 'virus.exe', type: '', size: 1 })).toBe('format')
    expect(feedbackFileProblem({ name: 'photo.gif', type: 'image/gif', size: 1 })).toBe('format')
    expect(feedbackFileProblem({ name: 'архив.zip', type: 'application/zip', size: 1 })).toBe(
      'format',
    )
  })

  it('отбивает файл больше лимита', () => {
    expect(feedbackFileProblem({ ...pdf, size: FEEDBACK_FILE_MAX_BYTES + 1 })).toBe('size')
  })
})
