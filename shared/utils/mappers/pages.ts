import type { PageResponseDto } from '#shared/types/dto/pages'
import type { HomeBrandRow } from '#shared/types/home'
import type {
  PageAwardsBlock,
  PageBenefitGroup,
  PageBenefitRate,
  PageBenefitsBlock,
  PageContactCardBlock,
  PageData,
  PageDocument,
  PageDirectionItem,
  PageDirectionsBlock,
  PageFaqBlock,
  PageFaqItem,
  PageFeatureItem,
  PageFeaturesBlock,
  PageFormBlock,
  PageHeroBlock,
  PageHeroButton,
  PageHeroTariff,
  PageMapRoute,
  PageMediaTextBlock,
  PageMediaTextPosition,
  PagePromoCard,
  PageSchemeBlock,
  PageSchemeLevel,
  PageStatItem,
  PageStepItem,
  PageStepsBlock,
  PageTabPointItem,
  PageTabsPointsBlock,
  PageTariffItem,
  PageTariffsBlock,
  PageTextBlock,
} from '#shared/types/page'
import { asRecord, fileUrl, sitePath, text } from '#shared/utils/apiRecord'
import { isEmail } from '#shared/utils/isEmail'
import { mapApiSeo } from '#shared/utils/mapApiSeo'
import { mapAwardCards } from '#shared/utils/mappers/awards'
import { mapHomeBrands } from '#shared/utils/mappers/home'
import { sanitizeApiHtml } from '#shared/utils/sanitizeApiHtml'

const FORM_KINDS = ['lease', 'ads', 'feedback'] as const
const MEDIA_TEXT_POSITIONS = ['left', 'right'] as const

/**
 * `data` блока конструктора: элемент `blocks[]` уже проверен на объект и тип.
 * Мапперы получают только содержимое и не повторяют проверку `type`.
 */
type BlockData = Record<string, unknown>

/** `GET /pages/{slug}` → UI: title, seo и блоки, которые читают экраны. */
export function mapPage(dto: PageResponseDto): PageData {
  const { slug, title, blocks, seo } = dto.data

  let form: PageFormBlock | null = null
  let contactCard: PageContactCardBlock | null = null
  let mapRoute: PageMapRoute | null = null
  let scheme: PageSchemeBlock | null = null
  let awards: PageAwardsBlock | null = null
  let hero: PageHeroBlock | null = null
  let tariffs: PageTariffsBlock | null = null
  let steps: PageStepsBlock | null = null
  let features: PageFeaturesBlock | null = null
  let stats: PageStatsBlock | null = null
  let directions: PageDirectionsBlock | null = null
  let tabsPoints: PageTabsPointsBlock | null = null
  let faq: PageFaqBlock | null = null
  let textBlock: PageTextBlock | null = null
  const documents: PageDocument[] = []
  const mediaTexts: PageMediaTextBlock[] = []
  const benefits: PageBenefitsBlock[] = []
  const promoCards: PagePromoCard[] = []
  let brands: HomeBrandRow[] = []

  for (const item of blocks) {
    const record = asRecord(item)
    const data = record ? asRecord(record.data) : null
    if (!record || !data) continue

    /** Один проход по блокам: тип `data` сразу выбирает маппер. */
    switch (text(record.type)) {
      case 'form':
        form ??= mapFormBlock(data)
        break
      case 'contact_card':
        contactCard ??= mapContactCardBlock(data)
        break
      case 'map_route':
        mapRoute ??= mapMapRoute(data)
        break
      case 'scheme':
        scheme ??= mapSchemeBlock(data)
        break
      case 'awards':
        awards ??= mapAwardsBlock(data)
        break
      case 'hero':
        hero ??= mapHeroBlock(data)
        break
      case 'tariffs':
        tariffs ??= mapTariffsBlock(data)
        break
      case 'steps':
        steps ??= mapStepsBlock(data)
        break
      case 'features':
        features ??= mapFeaturesBlock(data)
        break
      case 'stats':
        stats ??= mapStatsBlock(data)
        break
      case 'directions':
        directions ??= mapDirectionsBlock(data)
        break
      case 'tabs_points':
        tabsPoints ??= mapTabsPointsBlock(data)
        break
      case 'faq':
        faq ??= mapFaqBlock(data)
        break
      case 'text':
        textBlock ??= mapTextBlock(data)
        break
      case 'benefits': {
        const benefit = mapBenefitsBlock(data)
        if (benefit) benefits.push(benefit)
        break
      }
      case 'brands_marquee': {
        /** Бегущая строка одна: второй блок того же типа на странице не выводим. */
        if (!brands.length) brands = mapHomeBrands(asItems(data.items))
        break
      }
      case 'promo_cards':
        promoCards.push(...mapPromoCards(asItems(data.items)))
        break
      case 'documents':
        documents.push(...mapDocumentItems(data.items))
        break
      case 'media_text': {
        const block = mapMediaTextBlock(data)
        if (block) mediaTexts.push(block)
        break
      }
    }
  }

  return {
    slug: text(slug),
    title: text(title),
    seo: mapApiSeo(seo),
    form,
    contactCard,
    mapRoute,
    scheme,
    awards,
    documents,
    text: textBlock,
    mediaTexts,
    hero,
    tariffs,
    steps,
    benefits,
    features,
    stats,
    directions,
    tabsPoints,
    faq,
    brands,
    promoCards,
  }
}

/** `items[]` блока: всё, кроме массива, — пустой список. */
function asItems(value: unknown): readonly unknown[] {
  return Array.isArray(value) ? value : []
}

/**
 * Карточки `promo_cards`: без картинки карточка ломает кадр (иллюстрация — половина плитки),
 * поэтому пропускается; ссылка из CMS — только путь сайта. `button` — «Текст кнопки» из
 * админки, пустое поле остаётся пустой строкой: текст по умолчанию выбирает экран.
 */
function mapPromoCards(value: unknown): PagePromoCard[] {
  const items: PagePromoCard[] = []

  for (const item of asItems(value)) {
    const record = asRecord(item)
    if (!record) continue

    const title = text(record.title)
    const description = text(record.description)
    const image = fileUrl(record.image)
    if ((!title && !description) || !image) continue

    items.push({
      title,
      description,
      image,
      /** В блоке конструктора ссылка приходит как `link`; та же карточка на главной — `url`. */
      to: sitePath(record.link) || sitePath(record.url),
      button: text(record.button),
    })
  }

  return items
}

function mapFormBlock(data: BlockData): PageFormBlock | null {
  const kind = text(data.kind)
  if (!isFormKind(kind)) return null

  return {
    kind,
    title: text(data.title),
    description: text(data.description),
  }
}

/**
 * Блок `contact_card`: телефон и почта отдела плюс файл презентации. Без контактов карточка
 * не выводится: заголовок без данных — пустая плитка. Ссылки собираются здесь, чтобы экран
 * не разбирал номер и адрес заново; невалидный email остаётся текстом без `mailto`.
 */
function mapContactCardBlock(data: BlockData): PageContactCardBlock | null {
  const phone = text(data.phone)
  const email = text(data.email)
  if (!phone && !email) return null

  return {
    title: text(data.title),
    phone,
    phoneHref: phoneHref(phone),
    phoneExt: text(data.phone_ext),
    email,
    emailHref: isEmail(email) ? `mailto:${email}` : '',
    file: fileUrl(data.file),
    fileLabel: text(data.file_label),
    fileNote: text(data.file_note),
  }
}

/** Телефон в `tel:`: только цифры и ведущий `+`; список номеров через запятую ссылкой не делаем. */
function phoneHref(phone: string): string {
  if (!phone || /[,;/]/.test(phone)) return ''

  const compact = phone.replace(/[^\d+]/g, '')

  return compact.replace(/\D/g, '').length >= 5 ? `tel:${compact}` : ''
}

function mapMapRoute(data: BlockData): PageMapRoute | null {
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
function mapSchemeBlock(data: BlockData): PageSchemeBlock | null {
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

/** Блок `text`: лид страницы; пустой блок без заголовка и текста не выводим. */
function mapTextBlock(data: BlockData): PageTextBlock | null {
  const title = text(data.title)
  const html = sanitizeApiHtml(text(data.html))
  if (!title && !html) return null

  return { title, html }
}

/** Блок без заголовка и текста выводить нечего: картинка без подписи не нужна. */
function mapMediaTextBlock(data: BlockData): PageMediaTextBlock | null {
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
function mapAwardsBlock(data: BlockData): PageAwardsBlock | null {
  const items = mapAwardCards(asItems(data.items))
  if (!items.length) return null

  return { title: text(data.title), items }
}

function isFormKind(value: string): value is PageFormBlock['kind'] {
  return (FORM_KINDS as readonly string[]).includes(value)
}

/** Блок `hero`: тарифы и сноски из главного экрана; пустой блок не выводим. */
function mapHeroBlock(data: BlockData): PageHeroBlock | null {
  const hero: PageHeroBlock = {
    title: text(data.title),
    description: text(data.description),
    image: fileUrl(data.image),
    imageMobile: fileUrl(data.image_mobile),
    buttons: mapHeroButtons(data.buttons),
    tariffs: mapHeroTariffs(data.tariffs),
    /** Сноски — обычный текст: `\n` из CMS выводится через `white-space: pre-line`. */
    note: text(data.note),
  }

  const empty =
    !hero.title &&
    !hero.description &&
    !hero.image &&
    !hero.imageMobile &&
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
function mapTariffsBlock(data: BlockData): PageTariffsBlock | null {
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
function mapStepsBlock(data: BlockData): PageStepsBlock | null {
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
function mapBenefitsBlock(data: BlockData): PageBenefitsBlock | null {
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

/** Блок `stats`: цифры. Пустой блок (нет заголовка, текста, файлов и строк) не выводим. */
function mapStatsBlock(data: BlockData): PageStatsBlock | null {
  const block: PageStatsBlock = {
    title: text(data.title),
    description: text(data.description),
    image: fileUrl(data.image),
    video: fileUrl(data.video),
    items: mapStatItems(data.items),
  }

  const empty =
    !block.title && !block.description && !block.image && !block.video && !block.items.length

  return empty ? null : block
}

/**
 * Блок `directions`: секция карточек. Карточка без картинки пропускается —
 * иллюстрация занимает половину плитки.
 */
function mapDirectionsBlock(data: BlockData): PageDirectionsBlock | null {
  const block: PageDirectionsBlock = {
    title: text(data.title),
    description: text(data.description),
    items: mapDirectionItems(data.items),
  }

  if (!block.title && !block.description && !block.items.length) return null

  return block
}

function mapDirectionItems(value: unknown): PageDirectionItem[] {
  const items: PageDirectionItem[] = []

  for (const item of asItems(value)) {
    const record = asRecord(item)
    if (!record) continue

    const title = text(record.title)
    const description = text(record.description)
    const image = fileUrl(record.image)
    if ((!title && !description) || !image) continue

    items.push({
      title,
      description,
      image,
      stats: mapStatItems(record.stats),
    })
  }

  return items
}

function mapStatItems(value: unknown): PageStatItem[] {
  const items: PageStatItem[] = []

  for (const item of asItems(value)) {
    const record = asRecord(item)
    if (!record) continue

    const valueText = text(record.value)
    const label = text(record.label)
    if (!valueText && !label) continue

    items.push({ value: valueText, label })
  }

  return items
}

/** Блок `features`: постер секции и карточки с иконкой; старая текстовая иконка остаётся в `icon`. */
function mapFeaturesBlock(data: BlockData): PageFeaturesBlock | null {
  const items = mapFeatureItems(data.items)
  if (!items.length) return null

  return {
    title: text(data.title),
    description: text(data.description),
    image: fileUrl(data.image),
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
function mapTabsPointsBlock(data: BlockData): PageTabsPointsBlock | null {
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

/** Блок `faq`: вопрос без ответа даёт нераскрывающуюся строку аккордеона, поэтому пропускается. */
function mapFaqBlock(data: BlockData): PageFaqBlock | null {
  const items = mapFaqItems(data.items)
  if (!items.length) return null

  return { title: text(data.title), items }
}

function mapFaqItems(value: unknown): PageFaqItem[] {
  const items: PageFaqItem[] = []

  for (const item of asItems(value)) {
    const record = asRecord(item)
    if (!record) continue

    const question = text(record.question)
    const answer = sanitizeApiHtml(text(record.answer))
    if (!question || !answer) continue

    items.push({ question, answer })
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

/** Элементы `documents`; ссылки из `text` не подмешиваем. */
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
