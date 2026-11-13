import type { FormFileProblem } from '#shared/types/forms'
import { FORM_FILE_EXTENSIONS, formFileProblem } from '#shared/types/forms'

/** Тексты проблем вложения: правила API отдают код, форма показывает текст под кнопкой. */
export const formFileErrorText: Record<FormFileProblem, string> = {
  format: 'Недопустимый формат: pdf, doc, docx, ppt, pptx, jpg, jpeg, png',
  size: 'Файл больше 10 МБ',
}

/** `accept` файлового инпута: тот же список форматов, что у бэкенда. */
export const formFileAccept = FORM_FILE_EXTENSIONS.join(',')

/** Проблема вложения текстом: пустая строка — файл допустим. */
export function formFileError(file: { name: string; type: string; size: number }): string {
  const problem = formFileProblem(file)

  return problem ? formFileErrorText[problem] : ''
}
