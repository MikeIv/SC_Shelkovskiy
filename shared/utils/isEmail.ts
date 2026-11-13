/** Длина адреса по RFC 5321: локальная часть до 64, домен до 253, итого не больше 254. */
const MAX_EMAIL_LENGTH = 254
const MAX_LOCAL_LENGTH = 64
const MAX_DOMAIN_LENGTH = 253
const MAX_LABEL_LENGTH = 63

/**
 * Локальная часть: печатные ASCII-символы без разделителей `@`, `:`, `;` и пробелов.
 * Точки идут только между атомами — так отсекаются `.ivan@`, `ivan.@` и `i..van@`.
 */
const LOCAL_PATTERN = /^[A-Za-z0-9!#$%&'*+/=?^_`{|}~-]+(?:\.[A-Za-z0-9!#$%&'*+/=?^_`{|}~-]+)*$/

/** Метка домена: буквы, цифры и внутренние дефисы, от 1 до 63 символов. */
const LABEL_PATTERN = /^[A-Za-z0-9](?:[A-Za-z0-9-]*[A-Za-z0-9])?$/

/** TLD: от двух букв или punycode-домен. Одна буква (`a@b.c`) доменом не считается. */
const TLD_PATTERN = /^(?:[A-Za-z]{2,}|xn--[A-Za-z0-9-]+)$/i

/**
 * Строгая проверка email до контракта API.
 *
 * Одной регулярки `[^\s@]+@[^\s@]+\.[^\s@]+` мало: она пропускает `ivan@-mail..ru`,
 * `ivan.@mail.ru` и `ivan@mail.c` — адреса, по которым письмо не дойдёт и которые
 * бэкенд вернёт ошибкой 422 уже после отправки. Поэтому проверяются части адреса
 * по отдельности: точка только между атомами локальной части, метки домена без
 * ведущего и хвостового дефиса, минимум два символа в зоне.
 */
export function isEmail(value: string): boolean {
  const trimmed = value.trim()

  if (trimmed.length > MAX_EMAIL_LENGTH || /\s/u.test(trimmed)) return false

  const at = trimmed.indexOf('@')

  if (at <= 0 || at !== trimmed.lastIndexOf('@')) return false

  const local = trimmed.slice(0, at)
  const domain = trimmed.slice(at + 1)

  if (local.length > MAX_LOCAL_LENGTH || !LOCAL_PATTERN.test(local)) return false
  if (!domain || domain.length > MAX_DOMAIN_LENGTH) return false

  const labels = domain.split('.')

  if (labels.length < 2) return false

  const labelsOk = labels.every(
    (label) => label.length <= MAX_LABEL_LENGTH && LABEL_PATTERN.test(label),
  )

  return labelsOk && TLD_PATTERN.test(labels[labels.length - 1] ?? '')
}
