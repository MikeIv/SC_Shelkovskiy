/**
 * Помощники полей с маской: после форматирования модель и DOM расходятся, а нецифровые
 * клавиши гасятся до вставки. Общие для всех форм проекта — логика одна, формы разные.
 */

/**
 * Насыщенная маска возвращает то же значение, что уже в форме: модель не меняется,
 * Vue поле не перерисовывает, и в нём остаётся сырой ввод (лишние цифры, символы).
 * Поэтому после маски приводим DOM к модели руками.
 */
export function syncMaskedField(form: HTMLFormElement | null, field: string, value: string): void {
  const input = form?.querySelector<HTMLInputElement>(`input[name="${field}"]`)

  if (input && input.value !== value) {
    input.value = value
  }
}

/** Цифры в текстовом поле (ФИО) не нужны: клавиша гасится до ввода. */
export function blockDigitKey(event: KeyboardEvent): void {
  if (event.ctrlKey || event.metaKey || event.altKey) return
  if (/^\p{Nd}$/u.test(event.key)) event.preventDefault()
}

/** В телефоне допустимы только цифры: скобки, дефисы и «+» расставляет маска. */
export function blockNonDigitKey(event: KeyboardEvent): void {
  if (event.ctrlKey || event.metaKey || event.altKey) return
  if (event.key.length === 1 && !/^\d$/u.test(event.key)) event.preventDefault()
}
