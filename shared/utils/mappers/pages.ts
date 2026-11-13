import type { PageResponseDto } from '#shared/types/dto/pages'
import type {
  PageAwardsBlock,
  PageData,
  PageDocument,
  PageFormBlock,
  PageMapRoute,
  PageMediaTextBlock,
  PageMediaTextPosition,
  PageSchemeBlock,
  PageSchemeLevel,
} from '#shared/types/page'
import { asRecord, text } from '#shared/utils/apiRecord'
import { mapApiSeo } from '#shared/utils/mapApiSeo'
import { mapAwardCards } from '#shared/utils/mappers/awards'
import { sanitizeApiHtml } from '#shared/utils/sanitizeApiHtml'

const FORM_KINDS = ['lease', 'ads', 'feedback'] as const
const MEDIA_TEXT_POSITIONS = ['left', 'right'] as const

/** `GET /pages/{slug}` → UI: title, seo и блоки, которые читают экраны. */
export function mapPage(dto: PageResponseDto): PageData {
  const { slug, title, blocks, seo } = dto.data

  let form: PageFormBlock | null = null
  let mapRoute: PageMapRoute | null = null
  let scheme: PageSchemeBlock | null = null
  let awards: PageAwardsBlock | null = null

  for (const item of blocks) {
    if (!form) form = mapFormBlock(item)
    if (!mapRoute) mapRoute = mapMapRoute(item)
    if (!scheme) scheme = mapSchemeBlock(item)
    if (!awards) awards = mapAwardsBlock(item)
    if (form && mapRoute && scheme && awards) break
  }

  return {
    slug: text(slug),
    title: text(title),
    seo: mapApiSeo(seo),
    form,
    mapRoute,
    scheme,
    awards,
    documents: mapDocuments(blocks),
    mediaTexts: mapMediaTextBlocks(blocks),
  }
}

function mapFormBlock(item: unknown): PageFormBlock | null {
  const record = asRecord(item)
  if (!record || text(record.type) !== 'form') return null

  const data = asRecord(record.data)
  if (!data) return null

  const kind = text(data.kind)
  if (!isFormKind(kind)) return null

  return {
    kind,
    title: text(data.title),
    description: text(data.description),
  }
}

function mapMapRoute(item: unknown): PageMapRoute | null {
  const record = asRecord(item)
  if (!record || text(record.type) !== 'map_route') return null

  const data = asRecord(record.data)
  if (!data) return null

  const address = text(data.address)
  const coordinates = mapCoordinates(data.coordinates)
  if (!address || !coordinates) return null

  return { address, coordinates }
}

/** Пара чисел `[lng, lat]`; строки с `,` как десятичным разделителем тоже принимаем. */
function mapCoordinates(value: unknown): [number, number] | null {
  if (!Array.isArray(value) || value.length < 2) return null

  const lng = asCoord(value[0])
  const lat = asCoord(value[1])
  if (lng == null || lat == null) return null

  return [lng, lat]
}

function asCoord(value: unknown): number | null {
  if (typeof value === 'number' && Number.isFinite(value)) return value
  if (typeof value !== 'string') return null
  /** Пустое поле админки — не координата: `Number('')` вернул бы 0. */
  if (value.trim() === '') return null

  const parsed = Number(value.trim().replace(',', '.'))
  return Number.isFinite(parsed) ? parsed : null
}

/** Без уровней секции нечего переключать, поэтому такой блок пропускаем. */
function mapSchemeBlock(item: unknown): PageSchemeBlock | null {
  const record = asRecord(item)
  if (!record || text(record.type) !== 'scheme') return null

  const data = asRecord(record.data)
  if (!data) return null

  const levels = mapSchemeLevels(data.levels)
  if (!levels.length) return null

  return {
    title: text(data.title),
    caption: text(data.caption),
    levels,
  }
}

/** Уровень без подписи не выводится: у кнопки переключателя не было бы текста. */
function mapSchemeLevels(value: unknown): PageSchemeLevel[] {
  if (!Array.isArray(value)) return []

  const levels: PageSchemeLevel[] = []
  for (const item of value) {
    const record = asRecord(item)
    if (!record) continue

    const label = text(record.label)
    if (!label) continue

    levels.push({ label, image: fileUrl(record.image) })
  }

  return levels
}

/** Все блоки `media_text` в порядке вывода. */
function mapMediaTextBlocks(blocks: readonly unknown[]): PageMediaTextBlock[] {
  const mediaTexts: PageMediaTextBlock[] = []

  for (const item of blocks) {
    const block = mapMediaTextBlock(item)
    if (block) mediaTexts.push(block)
  }

  return mediaTexts
}

/** Блок без заголовка и текста выводить нечего: картинка без подписи не нужна. */
function mapMediaTextBlock(item: unknown): PageMediaTextBlock | null {
  const record = asRecord(item)
  if (!record || text(record.type) !== 'media_text') return null

  const data = asRecord(record.data)
  if (!data) return null

  const title = text(data.title)
  const html = sanitizeApiHtml(text(data.html))
  if (!title && !html) return null

  return {
    title,
    html,
    image: fileUrl(data.image),
    imagePosition: mediaTextPosition(text(data.image_position)),
  }
}

/** Нестандартную сторону из админки не угадываем: картинка остаётся слева. */
function mediaTextPosition(value: string): PageMediaTextPosition {
  return isMediaTextPosition(value) ? value : 'left'
}

function isMediaTextPosition(value: string): value is PageMediaTextPosition {
  return (MEDIA_TEXT_POSITIONS as readonly string[]).includes(value)
}

/** Блок `awards`: карточки того же формата, что `GET /awards`; пустой список не выводим. */
function mapAwardsBlock(item: unknown): PageAwardsBlock | null {
  const record = asRecord(item)
  if (!record || text(record.type) !== 'awards') return null

  const data = asRecord(record.data)
  if (!data) return null

  const items = mapAwardCards(Array.isArray(data.items) ? data.items : [])
  if (!items.length) return null

  return { title: text(data.title), items }
}

function isFormKind(value: string): value is PageFormBlock['kind'] {
  return (FORM_KINDS as readonly string[]).includes(value)
}

/** Блоки `documents` в порядке вывода. Ссылки из `text` не подмешиваем. */
function mapDocuments(blocks: readonly unknown[]): PageDocument[] {
  const documents: PageDocument[] = []

  for (const item of blocks) {
    const record = asRecord(item)
    if (!record || text(record.type) !== 'documents') continue

    const data = asRecord(record.data)
    if (!data) continue

    documents.push(...mapDocumentItems(data.items))
  }

  return documents
}

function mapDocumentItems(value: unknown): PageDocument[] {
  if (!Array.isArray(value)) return []

  const items: PageDocument[] = []
  for (const item of value) {
    const record = asRecord(item)
    if (!record) continue

    const title = text(record.title)
    const url = fileUrl(record.url)
    if (!title || !url) continue

    items.push({ title, url })
  }

  return items
}

function fileUrl(value: unknown): string {
  const url = text(value)
  if (!url || url === '#') return ''
  if (url.startsWith('/') && !url.startsWith('//')) return url
  if (url.startsWith('https://') || url.startsWith('http://')) return url
  return ''
}
