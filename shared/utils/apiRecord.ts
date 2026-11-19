/**
 * Общие примитивы разбора ответа API: мапперы принимают `unknown` и достают поля через них,
 * поэтому плоский объект, строка и путь сайта описаны в одном месте.
 */

/** Плоский объект без массивов и `null` — иначе `undefined`. */
export function asRecord(value: unknown): Record<string, unknown> | undefined {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return undefined
  return value as Record<string, unknown>
}

/** Строка без пробелов; всё остальное (числа, `null`, объекты) — пустая строка. */
export function text(value: unknown): string {
  return typeof value === 'string' ? value.trim() : ''
}

/** В ссылку попадает только путь сайта: внешний URL из CMS не становится ссылкой. */
export function sitePath(value: unknown): string {
  const path = text(value)
  if (!path.startsWith('/') || path.startsWith('//')) return ''
  return path
}

/**
 * Ссылка на файл из админки: путь сайта или `http(s)`. Заглушка `#`, протокол-относительный
 * `//host` и чужие схемы (`javascript:`, `data:`) не проходят — поле считается пустым.
 */
export function fileUrl(value: unknown): string {
  const url = text(value)
  if (!url || url === '#') return ''
  if (url.startsWith('/') && !url.startsWith('//')) return url
  if (url.startsWith('https://') || url.startsWith('http://')) return url
  return ''
}

/**
 * Внешняя ссылка из CMS: `http(s)` как есть, адрес без схемы получает `https`.
 * Чужие схемы (`javascript:`, `data:`, `mailto:`) и протокол-относительные `//host` не проходят.
 */
export function externalUrl(value: unknown): string {
  const url = text(value)
  if (!url || /\s/.test(url) || url.startsWith('//')) return ''
  if (/^https?:\/\//i.test(url)) return url
  if (/^[a-z][a-z0-9+.-]*:/i.test(url)) return ''
  return `https://${url}`
}
