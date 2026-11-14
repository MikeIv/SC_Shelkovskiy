import type { PageResponseDto } from '#shared/types/dto/pages'
import type {
  PageAwardsBlock,
  PageBenefitGroup,
  PageBenefitRate,
  PageBenefitsBlock,
  PageData,
  PageDocument,
  PageFeatureItem,
  PageFeaturesBlock,
  PageFormBlock,
  PageHeroBlock,
  PageHeroButton,
  PageHeroTariff,
  PageMapRoute,
  PageMediaTextBlock,
  PageMediaTextPosition,
  PageSchemeBlock,
  PageSchemeLevel,
  PageStepItem,
  PageStepsBlock,
  PageTabPointItem,
  PageTabsPointsBlock,
  PageTariffItem,
  PageTariffsBlock,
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
  let hero: PageHeroBlock | null = null
  let tariffs: PageTariffsBlock | null = null
  let steps: PageStepsBlock | null = null
  let features: PageFeaturesBlock | null = null
  let tabsPoints: PageTabsPointsBlock | null = null
  const benefits: PageBenefitsBlock[] = []

  for (const item of blocks) {
    if (!form) form = mapFormBlock(item)
    if (!mapRoute) mapRoute = mapMapRoute(item)
    if (!scheme) scheme = mapSchemeBlock(item)
    if (!awards) awards = mapAwardsBlock(item)
    if (!hero) hero = mapHeroBlock(item)
    if (!tariffs) tariffs = mapTariffsBlock(item)
    if (!steps) steps = mapStepsBlock(item)
    if (!features) features = mapFeaturesBlock(item)
    if (!tabsPoints) tabsPoints = mapTabsPointsBlock(item)

    const benefit = mapBenefitsBlock(item)
    if (benefit) benefits.push(benefit)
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
    hero,
    tariffs,
    steps,
    benefits,
    features,
    tabsPoints,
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

/** Блок `hero`: тарифы и сноски из главного экрана; пустой блок не выводим. */
function mapHeroBlock(item: unknown): PageHeroBlock | null {
  const record = asRecord(item)
  if (!record || text(record.type) !== 'hero') return null

  const data = asRecord(record.data)
  if (!data) return null

  const hero: PageHeroBlock = {
    title: text(data.title),
    description: text(data.description),
    image: fileUrl(data.image),
    buttons: mapHeroButtons(data.buttons),
    tariffs: mapHeroTariffs(data.tariffs),
    /** Сноски — обычный текст: `\n` из CMS выводится через `white-space: pre-line`. */
    note: text(data.note),
  }

  const empty =
    !hero.title &&
    !hero.description &&
    !hero.image &&
    !hero.buttons.length &&
    !hero.tariffs.length &&
    !hero.note

  return empty ? null : hero
}

function mapHeroButtons(value: unknown): PageHeroButton[] {
  if (!Array.isArray(value)) return []

  const buttons: PageHeroButton[] = []
  for (const item of value) {
    const record = asRecord(item)
    if (!record) continue

    const label = text(record.label)
    const url = fileUrl(record.url)
    if (!label || !url) continue

    buttons.push({ label, url })
  }

  return buttons
}

function mapHeroTariffs(value: unknown): PageHeroTariff[] {
  if (!Array.isArray(value)) return []

  const tariffs: PageHeroTariff[] = []
  for (const item of value) {
    const record = asRecord(item)
    if (!record) continue

    const label = text(record.label)
    const price = text(record.price)
    if (!label && !price) continue

    tariffs.push({ label, price })
  }

  return tariffs
}

/** Блок `tariffs` парковки: без карточек абонементов секции нечего выводить. */
function mapTariffsBlock(item: unknown): PageTariffsBlock | null {
  const record = asRecord(item)
  if (!record || text(record.type) !== 'tariffs') return null

  const data = asRecord(record.data)
  if (!data) return null

  const items = mapTariffItems(data.items)
  if (!items.length) return null

  return {
    title: text(data.title),
    description: text(data.description),
    items,
    note: sanitizeApiHtml(text(data.note)),
  }
}

function mapTariffItems(value: unknown): PageTariffItem[] {
  if (!Array.isArray(value)) return []

  const items: PageTariffItem[] = []
  for (const item of value) {
    const record = asRecord(item)
    if (!record) continue

    const label = text(record.label)
    const price = text(record.price)
    if (!label && !price) continue

    items.push({
      label,
      price,
      unit: text(record.unit),
      image: fileUrl(record.image),
    })
  }

  return items
}

/** Блок `steps`: шаги «Условия»; без шагов блок не выводим. */
function mapStepsBlock(item: unknown): PageStepsBlock | null {
  const record = asRecord(item)
  if (!record || text(record.type) !== 'steps') return null

  const data = asRecord(record.data)
  if (!data) return null

  const items = mapStepItems(data.items)
  if (!items.length) return null

  return {
    title: text(data.title),
    description: text(data.description),
    itemsTitle: text(data.items_title),
    items,
  }
}

function mapStepItems(value: unknown): PageStepItem[] {
  if (!Array.isArray(value)) return []

  const items: PageStepItem[] = []
  for (const item of value) {
    const record = asRecord(item)
    if (!record) continue

    const title = text(record.title)
    const body = text(record.text)
    if (!title && !body) continue

    items.push({
      number: text(record.number),
      title,
      text: body,
      image: fileUrl(record.image),
    })
  }

  return items
}

/** Блок `benefits`: у группы `title` может быть `null` — тогда выводим описание. */
function mapBenefitsBlock(item: unknown): PageBenefitsBlock | null {
  const record = asRecord(item)
  if (!record || text(record.type) !== 'benefits') return null

  const data = asRecord(record.data)
  if (!data) return null

  const groups = mapBenefitGroups(data.groups)
  if (!groups.length) return null

  return { title: text(data.title), groups }
}

function mapBenefitGroups(value: unknown): PageBenefitGroup[] {
  if (!Array.isArray(value)) return []

  const groups: PageBenefitGroup[] = []
  for (const item of value) {
    const record = asRecord(item)
    if (!record) continue

    const group: PageBenefitGroup = {
      title: text(record.title),
      description: text(record.description),
      rates: mapBenefitRates(record.rates),
      notes: mapTextList(record.notes),
    }

    if (!group.title && !group.description && !group.rates.length && !group.notes.length) continue

    groups.push(group)
  }

  return groups
}

function mapBenefitRates(value: unknown): PageBenefitRate[] {
  if (!Array.isArray(value)) return []

  const rates: PageBenefitRate[] = []
  for (const item of value) {
    const record = asRecord(item)
    if (!record) continue

    const label = text(record.label)
    const rateValue = text(record.value)
    if (!label && !rateValue) continue

    rates.push({ label, value: rateValue })
  }

  return rates
}

/** Блок `features`: карточки с иконкой; старая текстовая иконка остаётся в `icon`. */
function mapFeaturesBlock(item: unknown): PageFeaturesBlock | null {
  const record = asRecord(item)
  if (!record || text(record.type) !== 'features') return null

  const data = asRecord(record.data)
  if (!data) return null

  const items = mapFeatureItems(data.items)
  if (!items.length) return null

  return {
    title: text(data.title),
    description: text(data.description),
    items,
  }
}

function mapFeatureItems(value: unknown): PageFeatureItem[] {
  if (!Array.isArray(value)) return []

  const items: PageFeatureItem[] = []
  for (const item of value) {
    const record = asRecord(item)
    if (!record) continue

    const title = text(record.title)
    const body = text(record.text)
    if (!title && !body) continue

    items.push({
      title,
      text: body,
      image: fileUrl(record.image),
      icon: text(record.icon),
    })
  }

  return items
}

/** Блок `tabs_points`: `html` — текст вкладки, уже очищенный. */
function mapTabsPointsBlock(item: unknown): PageTabsPointsBlock | null {
  const record = asRecord(item)
  if (!record || text(record.type) !== 'tabs_points') return null

  const data = asRecord(record.data)
  if (!data) return null

  const items = mapTabPointItems(data.items)
  if (!items.length) return null

  return { title: text(data.title), items }
}

function mapTabPointItems(value: unknown): PageTabPointItem[] {
  if (!Array.isArray(value)) return []

  const items: PageTabPointItem[] = []
  for (const item of value) {
    const record = asRecord(item)
    if (!record) continue

    const title = text(record.title)
    if (!title) continue

    items.push({
      title,
      html: sanitizeApiHtml(text(record.html)),
      image: fileUrl(record.image),
      points: mapTextList(record.points),
    })
  }

  return items
}

/** Массив строк из CMS без пустых элементов. */
function mapTextList(value: unknown): string[] {
  if (!Array.isArray(value)) return []

  const items: string[] = []
  for (const item of value) {
    const line = text(item)
    if (line) items.push(line)
  }

  return items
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
