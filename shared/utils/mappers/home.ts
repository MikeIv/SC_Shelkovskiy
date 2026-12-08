import type {
  HomeBrandItem,
  HomeBrandRow,
  HomeGalleryAlbum,
  HomeIntroSlide,
  HomeLoyaltyCard,
  HomePageData,
} from '#shared/types/home'
import type { NewsCardItem, NewsTagVariant } from '#shared/types/news'
import type { HomeResponseDto, HomeSlideDto } from '#shared/types/dto/home'
import { asRecord, externalUrl, fileUrl, sitePath, text } from '#shared/utils/apiRecord'
import { formatApiDate } from '#shared/utils/formatApiDate'
import { formatApiPeriodUntil } from '#shared/utils/formatApiPeriod'
import { parseHomeIntroBannerTheme } from '#shared/utils/homeIntroBannerTheme'
import { toHomeLoyaltyCard } from '#shared/utils/mappers/promoCard'
import { resolveAlt } from '#shared/utils/resolveAlt'

const FEED_TAGS: Record<string, { tagLabel: string; tagVariant: NewsTagVariant }> = {
  news: { tagLabel: 'Новость', tagVariant: 'news' },
  action: { tagLabel: 'Акция', tagVariant: 'action' },
  smi: { tagLabel: 'СМИ о нас', tagVariant: 'smi' },
}

export function mapHome(dto: HomeResponseDto): HomePageData {
  return {
    slides: mapHomeIntroSlides(dto),
    feed: mapHomeFeed(dto.data.feed),
    brands: mapHomeBrands(dto.data.brands),
    categories: mapHomeCategories(dto.data.categories),
    gallery: mapHomeGallery(dto.data.gallery),
    promoCards: mapHomePromoCards(dto.data.promo_cards),
    videoUrl: text(dto.data.video_url) || null,
  }
}

/**
 * Карточки `promo_cards` главной. Ссылка — `url` админки; карточка без картинки пропускается,
 * иллюстрация — половина плитки. Текст кнопки приходит в `button`, при `null` — свой по варианту.
 */
export function mapHomePromoCards(value: unknown): HomeLoyaltyCard[] {
  if (!Array.isArray(value)) return []

  const cards: HomeLoyaltyCard[] = []
  for (const item of value) {
    const record = asRecord(item)
    if (!record) continue

    const title = text(record.title)
    const description = text(record.description)
    const image = fileUrl(record.image)
    if ((!title && !description) || !image) continue

    cards.push(
      toHomeLoyaltyCard(
        {
          title,
          description,
          image,
          to: sitePath(record.url),
          button: text(record.button),
        },
        cards.length,
      ),
    )
  }

  return cards
}

export function mapHomeIntroSlides(dto: HomeResponseDto): HomeIntroSlide[] {
  return dto.data.slides.flatMap((slide) => {
    const mapped = mapHomeIntroSlide(slide)
    return mapped ? [mapped] : []
  })
}

export function mapHomeFeed(items: readonly unknown[]): NewsCardItem[] {
  return items.flatMap((item) => {
    const mapped = mapFeedItem(item)
    return mapped ? [mapped] : []
  })
}

/**
 * Бренды бегущей строки. Живой `brands[]` отдаёт `slug`, `name`, `logo`, `image`, `url`,
 * хотя схема элемента в OpenAPI не описана. В ленту идёт `image` — фото для строки, `logo`
 * остаётся фолбэком. Ссылка — `url` страницы арендатора, внешний URL ссылкой не становится.
 * В макете две строки, а API отдаёт плоский список: делим его пополам (макет: 4 + 5).
 * Формы логотипов в контракте нет: макет чередует прямоугольник и круг по позиции в ленте.
 */
export function mapHomeBrands(items: readonly unknown[]): HomePageData['brands'] {
  const entries = items.flatMap((item) => {
    const record = asRecord(item)
    if (!record) return []

    const id = text(record.slug)
    const name = text(record.name)
    const imageSrc = text(record.image) || text(record.logo)
    if (!id || !name || !imageSrc) return []

    const to = sitePath(record.url)

    return [
      {
        id,
        name,
        imageSrc,
        // Название выведено рядом текстом — картинка декоративная.
        imageAlt: '',
        ...(to ? { to } : {}),
      },
    ]
  })

  /* Figma brand: 1-й логотип — прямоугольник, 2-й — круг, дальше чередование повторяется. */
  const brands: HomeBrandItem[] = entries.map((item, index) => ({
    ...item,
    shape: index % 2 === 0 ? 'squircle' : 'circle',
  }))

  if (brands.length === 0) return []

  /* Вторая строка макета плотнее первой (4 + 5): остаток уходит вниз. */
  const splitAt = Math.max(1, Math.floor(brands.length / 2))
  const rows: HomeBrandRow[] = [
    { id: 'top', direction: 'rtl', items: brands.slice(0, splitAt) },
    { id: 'bottom', direction: 'ltr', items: brands.slice(splitAt) },
  ]

  return rows.filter((row) => row.items.length > 0)
}

/**
 * Плитки категорий: `slug`, `title` и пара картинок (`image_left` / `image_right`) —
 * в админке их две под два кадра блока. Плитка без slug или без одной из картинок
 * ломала бы кадр, поэтому пропускается: остальные показываются из API.
 *
 * Ссылка — `url` админки (каталог с фильтром); внешние адреса не проходят, и тогда
 * плитка остаётся только переключателем картинок.
 */
export function mapHomeCategories(items: readonly unknown[]): HomePageData['categories'] {
  return items.flatMap((item) => {
    const record = asRecord(item)
    if (!record) return []

    const id = text(record.slug)
    const leftImageSrc = text(record.image_left)
    const rightImageSrc = text(record.image_right)
    if (!id || !leftImageSrc || !rightImageSrc) return []

    const title = text(record.title)
    const imageAlt = resolveAlt(title)
    const to = sitePath(record.url)

    return [
      {
        id,
        title,
        leftImageSrc,
        leftImageAlt: imageAlt,
        rightImageSrc,
        rightImageAlt: imageAlt,
        ...(to ? { to } : {}),
      },
    ]
  })
}

export function mapHomeGallery(items: readonly unknown[]): HomeGalleryAlbum[] {
  return items.flatMap((item) => {
    const mapped = mapGalleryItem(item)
    return mapped ? [mapped] : []
  })
}

function mapHomeIntroSlide(slide: HomeSlideDto): HomeIntroSlide | undefined {
  if (typeof slide.image !== 'string') return undefined

  const imageSrc = slide.image.trim()
  if (!imageSrc) return undefined

  const title = typeof slide.title === 'string' ? slide.title : ''
  const description = typeof slide.description === 'string' ? slide.description.trim() : ''
  const imageSrcMobile = typeof slide.image_mobile === 'string' ? slide.image_mobile.trim() : ''

  /* Админка принимает и относительный путь, и полный URL: путь становится ссылкой
     роутера, чужой адрес — внешней ссылкой в новой вкладке. */
  const path = sitePath(slide.url)
  const external = path ? '' : externalUrl(slide.url)
  const to = path || external
  const theme = parseHomeIntroBannerTheme(slide.theme)

  return {
    id: String(slide.id),
    title,
    ...(description ? { description } : {}),
    imageSrc,
    ...(imageSrcMobile ? { imageSrcMobile } : {}),
    imageAlt: resolveAlt(title),
    ...(theme ? { theme } : {}),
    ...(to ? { to } : {}),
    ...(external ? { external: true } : {}),
  }
}

export function mapFeedItem(item: unknown): NewsCardItem | undefined {
  const record = asRecord(item)
  if (!record) return undefined

  const id = text(record.slug)
  if (!id) return undefined

  const title = text(record.title)
  const type = text(record.type)
  const tag = FEED_TAGS[type] ?? { tagLabel: type, tagVariant: 'other' as const }
  const source = asRecord(record.source)
  /** Логотип издания (`source.logo`): у СМИ он заменяет название в строке источника. */
  const sourceLogoSrc = fileUrl(source?.logo)
  const to = sitePath(record.url)

  return {
    id,
    imageSrc: text(record.image),
    imageAlt: resolveAlt(title),
    date: feedDate(record, type),
    category: source ? text(source.name) : '',
    ...(sourceLogoSrc ? { sourceLogoSrc } : {}),
    title,
    tagLabel: tag.tagLabel,
    tagVariant: tag.tagVariant,
    ...(to ? { to } : {}),
  }
}

function feedDate(record: Record<string, unknown>, type: string): string {
  if (type === 'action') {
    const period = asRecord(record.period)
    const until = formatApiPeriodUntil(period ? text(period.to) : '')
    if (until) return until
  }

  return formatApiDate(text(record.date))
}

function mapGalleryItem(item: unknown): HomeGalleryAlbum | undefined {
  const record = asRecord(item)
  if (!record) return undefined

  const id = text(record.slug)
  const imageSrc = text(record.cover)
  if (!id || !imageSrc) return undefined

  const title = text(record.title)
  const photoCount = photoCountOf(record.photos_count)

  return {
    id,
    title,
    date: formatApiDate(text(record.date), { numeric: true }),
    imageSrc,
    imageAlt: resolveAlt(title),
    photoCount,
    ...(record.has_video === true ? { hasVideo: true } : {}),
    ...(photoCount > 0 ? { photos: [imageSrc] } : {}),
  }
}

function photoCountOf(value: unknown): number {
  if (typeof value !== 'number' || !Number.isFinite(value) || value <= 0) return 0
  return Math.floor(value)
}
