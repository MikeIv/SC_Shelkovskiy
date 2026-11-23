/**
 * Поиск по названиям: нормализация, транслитерация и сравнение с опечатками.
 * Общий для каталога (`useCatalogFilters`) и глобального поиска в шапке.
 *
 * Зачем транслитерация: бренды в каталоге записаны латиницей (`ASKONA`), а ищут
 * их кириллицей («аскона»). В записи хранятся обе формы, запрос переводится тоже —
 * так закрываются все четыре комбинации «кириллица/латиница» в запросе и названии.
 */

/** Индексируемая запись: нормализованные формы строки (оригинал и латиница) и их слова. */
export type SearchEntry = {
  forms: readonly string[]
  words: readonly string[]
}

/** Разобранный запрос: слова каждой формы (оригинал и латиница). */
export type SearchQuery = {
  forms: readonly (readonly string[])[]
}

/** Транслитерация RU→Latin: кириллица в латиницу, остальные символы не трогаем. */
const TRANSLIT: Record<string, string> = {
  а: 'a',
  б: 'b',
  в: 'v',
  г: 'g',
  д: 'd',
  е: 'e',
  ж: 'zh',
  з: 'z',
  и: 'i',
  й: 'y',
  к: 'k',
  л: 'l',
  м: 'm',
  н: 'n',
  о: 'o',
  п: 'p',
  р: 'r',
  с: 's',
  т: 't',
  у: 'u',
  ф: 'f',
  х: 'kh',
  ц: 'ts',
  ч: 'ch',
  ш: 'sh',
  щ: 'shch',
  ъ: '',
  ы: 'y',
  ь: '',
  э: 'e',
  ю: 'yu',
  я: 'ya',
  ё: 'e',
}

/** Короче четырёх символов не сравниваем с опечатками: слишком много ложных совпадений. */
const FUZZY_MIN_LENGTH = 4

/** Диакритика, оставшаяся после NFKD: `ё` → `е`, `é` → `e`, `й` → `и`. */
const COMBINING_MARKS = /[\u0300-\u036f]/g

/**
 * Приводит строку к сравнимому виду: без регистра, диакритики и типографики
 * (`585*Золотой` → `585 золотои`, `COLIN’S` → `colin s`). Потеря «й» — намеренная:
 * так запрос «золотои» (частая опечатка) совпадает с названием.
 */
export function normalizeSearchText(value: string): string {
  return toSearchForm(value.normalize('NFKD').replace(COMBINING_MARKS, ''))
}

/**
 * Латиница для строки: `аскона` → `askona`, `золотой` → `zolotoy`.
 * «й» переводится в `y` до декомпозиции — иначе NFKD превращает её в «и»
 * и латинское написание бренда (`zolotoy`) перестаёт совпадать.
 */
export function transliterateSearchText(value: string): string {
  const source = value.replace(/й/gi, 'y')
  const normalized = toSearchForm(source.normalize('NFKD').replace(COMBINING_MARKS, ''))

  return [...normalized].map((char) => TRANSLIT[char] ?? char).join('')
}

function toSearchForm(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim()
}

/** Запись индекса из строк: название, синонимы из админки — всё в одной записи. */
export function buildSearchEntry(texts: readonly (string | null | undefined)[]): SearchEntry {
  const forms = new Set<string>()

  for (const text of texts) {
    const normalized = normalizeSearchText(text ?? '')
    if (!normalized) continue

    forms.add(normalized)
    /* Транслитерируем исходную строку: в нормализованной «й» уже стала «и». */
    forms.add(transliterateSearchText(text ?? ''))
  }

  const formList = [...forms]
  const words = [...new Set(formList.flatMap((form) => form.split(' ').filter(Boolean)))]

  return { forms: formList, words }
}

/**
 * Разбор запроса: формы (оригинал и латиница) и их слова. Считается один раз
 * на ввод, а не на каждый элемент выдачи.
 */
export function buildSearchQuery(query: string): SearchQuery | null {
  const normalized = normalizeSearchText(query)
  if (!normalized) return null

  const forms = new Set([normalized, transliterateSearchText(query)])
  const tokens = [...forms]
    .map((form) => form.split(' ').filter(Boolean))
    .filter((formTokens) => formTokens.length > 0)

  return tokens.length > 0 ? { forms: tokens } : null
}

/**
 * Оценка совпадения: 4 — точное слово, 3 — начало слова, 2 — вхождение,
 * 1 — опечатка в пределах порога, 0 — не найдено. Многословный запрос требует
 * совпадения каждого слова (оценка — минимум по словам).
 */
export function searchQueryScore(entry: SearchEntry, query: SearchQuery): number {
  if (entry.forms.length === 0) return 0

  let best = 0

  for (const tokens of query.forms) {
    best = Math.max(best, scoreForm(entry, tokens))

    if (best >= 4) return best
  }

  return best
}

/** Оценка совпадения по строке — разбор запроса внутри (для одиночных вызовов). */
export function searchEntryScore(entry: SearchEntry, query: string): number {
  const parsed = buildSearchQuery(query)
  return parsed ? searchQueryScore(entry, parsed) : 0
}

function scoreForm(entry: SearchEntry, tokens: readonly string[]): number {
  if (tokens.length === 0) return 0

  let score = 4

  for (const token of tokens) {
    const tokenScore = scoreToken(entry, token)

    if (tokenScore === 0) return 0

    score = Math.min(score, tokenScore)
  }

  return score
}

function scoreToken(entry: SearchEntry, token: string): number {
  if (entry.words.includes(token)) return 4
  if (token.length >= 2 && entry.words.some((word) => word.startsWith(token))) return 3
  if (token.length >= 3 && entry.forms.some((form) => form.includes(token))) return 2

  if (token.length >= FUZZY_MIN_LENGTH) {
    /* Первая буква должна совпасть, иначе «аскона» тянет «слона» и «оптику». */
    const maxDistance = token.length <= 6 ? 1 : 2
    const known = entry.words.some(
      (word) =>
        word.length >= 3 &&
        word[0] === token[0] &&
        editDistance(word, token, maxDistance) <= maxDistance,
    )

    if (known) return 1
  }

  return 0
}

/**
 * Расстояние Дамерау–Левенштейна (перестановки соседних букв считаются за одну).
 * Выходит за `max` — сразу отдаёт `max + 1`, дальше сравнивать незачем.
 */
function editDistance(a: string, b: string, max: number): number {
  if (a === b) return 0
  if (Math.abs(a.length - b.length) > max) return max + 1

  let previous = Array.from({ length: b.length + 1 }, (_, index) => index)
  let previousPrevious: number[] | null = null

  for (let i = 1; i <= a.length; i += 1) {
    const current = new Array<number>(b.length + 1).fill(0)
    current[0] = i
    let rowMin = current[0] ?? 0

    for (let j = 1; j <= b.length; j += 1) {
      const substitution = (previous[j - 1] ?? 0) + (a[i - 1] === b[j - 1] ? 0 : 1)
      let distance = Math.min((previous[j] ?? 0) + 1, (current[j - 1] ?? 0) + 1, substitution)

      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
        distance = Math.min(distance, (previousPrevious?.[j - 2] ?? Infinity) + 1)
      }

      current[j] = distance
      rowMin = Math.min(rowMin, distance)
    }

    if (rowMin > max) return max + 1

    previousPrevious = previous
    previous = current
  }

  return previous[b.length] ?? max + 1
}
