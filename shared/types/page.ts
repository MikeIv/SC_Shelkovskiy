import type { AwardsItem } from '#shared/types/awards'
import type { HomeBrandRow } from '#shared/types/home'
import type { ApiSeo } from '#shared/types/seo'

/** Блок `form` страницы-конструктора (`GET /pages/{slug}`). */
export type PageFormBlock = {
  kind: 'lease' | 'ads' | 'feedback'
  title: string
  description: string
}

/**
 * Блок `contact_card`: контакты отдела и презентация. `phoneHref`/`emailHref` собирает маппер —
 * экран не разбирает номер и адрес заново. Пустой `file` — файла презентации в CMS нет.
 */
export type PageContactCardBlock = {
  title: string
  phone: string
  phoneHref: string
  /** Добавочные номера списком, как ввёл редактор: подпись «добавочные» ставит экран. */
  phoneExt: string
  email: string
  emailHref: string
  file: string
  fileLabel: string
  fileNote: string
}

/**
 * Блок `map_route`. В админке: «долгота, затем широта» —
 * тот же порядок, что у Яндекс.Карт (`[lng, lat]`).
 */
export type PageMapRoute = {
  address: string
  coordinates: [number, number]
}

/** Файл из блока `documents` страницы-конструктора. */
export type PageDocument = {
  title: string
  url: string
}

/**
 * Уровень блока `scheme`: `label` — подпись переключателя (`-2`), `image` — схема уровня.
 * Пустая строка — картинки в CMS нет, страница подставляет свою.
 */
export type PageSchemeLevel = {
  label: string
  image: string
}

/** Блок `scheme`: схема по уровням с переключателем. */
export type PageSchemeBlock = {
  title: string
  caption: string
  levels: PageSchemeLevel[]
}

/** Сторона картинки в блоке `media_text`. */
export type PageMediaTextPosition = 'left' | 'right'

/** Блок `media_text`: картинка и текст. Пустой `image` — картинки в CMS нет. */
export type PageMediaTextBlock = {
  title: string
  /** HTML из CMS после `sanitizeApiHtml`. */
  html: string
  image: string
  imagePosition: PageMediaTextPosition
}

/** Блок `text`: заголовок и текст. `html` уже прошёл `sanitizeApiHtml`. */
export type PageTextBlock = {
  title: string
  html: string
}

/** Блок `awards`: последние награды — те же карточки, что у `GET /awards`. */
export type PageAwardsBlock = {
  title: string
  items: AwardsItem[]
}

/** Тариф главного экрана: подпись и цена. */
export type PageHeroTariff = {
  label: string
  price: string
}

/** Кнопка героя. `url` — путь сайта или внешняя ссылка; пустой URL не выводится. */
export type PageHeroButton = {
  label: string
  url: string
}

/**
 * Блок `hero`: заголовок, текст, картинка, кнопки, тарифы и сноски.
 * `imageMobile` — кадр для телефона (`image_mobile`); пустая строка — отдельного кадра нет.
 * `note` — обычный текст: переносы строк в CMS значимы и сохраняются при выводе.
 */
export type PageHeroBlock = {
  title: string
  description: string
  image: string
  imageMobile: string
  buttons: PageHeroButton[]
  tariffs: PageHeroTariff[]
  note: string
}

/** Карточка абонемента блока `tariffs`. Пустой `image` — картинки в CMS нет. */
export type PageTariffItem = {
  label: string
  price: string
  unit: string
  image: string
}

/** Блок `tariffs`: абонементы и примечание (HTML после `sanitizeApiHtml`). */
export type PageTariffsBlock = {
  title: string
  description: string
  items: PageTariffItem[]
  note: string
}

/** Шаг блока `steps`. `image` — картинка шага, пустая строка — её нет в CMS. */
export type PageStepItem = {
  number: string
  title: string
  text: string
  image: string
}

/** Блок `steps`: заголовок, описание, подпись списка (`items_title`) и шаги. */
export type PageStepsBlock = {
  title: string
  description: string
  itemsTitle: string
  items: PageStepItem[]
}

/** Ставка группы льгот: подпись и значение. */
export type PageBenefitRate = {
  label: string
  value: string
}

/**
 * Группа льгот. `title` необязателен: у группы «Специальные условия» его нет,
 * а описание идёт отдельным полем.
 */
export type PageBenefitGroup = {
  title: string
  description: string
  rates: PageBenefitRate[]
  notes: string[]
}

/** Блок `benefits`: карточка с заголовком и группами льгот. */
export type PageBenefitsBlock = {
  title: string
  groups: PageBenefitGroup[]
}

/**
 * Карточка блока `features`. `image` — загруженная иконка, `icon` — старый код иконки:
 * если картинки нет, страница берёт свою иконку по порядку.
 */
export type PageFeatureItem = {
  title: string
  text: string
  image: string
  icon: string
}

/** Блок `features`: заголовок, описание, постер секции и карточки. */
export type PageFeaturesBlock = {
  title: string
  description: string
  /** Постер секции; пустая строка — картинки в CMS нет, страница берёт свою. */
  image: string
  items: PageFeatureItem[]
}

/** Строка блока `stats` и карточки `directions`: значение и подпись. */
export type PageStatItem = {
  value: string
  label: string
}

/**
 * Блок `stats`: заголовок, описание, постер (`image`), видео и цифры.
 * Пустые `image` и `video` — файлов в CMS нет.
 */
export type PageStatsBlock = {
  title: string
  description: string
  image: string
  video: string
  items: PageStatItem[]
}

/** Карточка блока `directions`. Пустой `image` маппер не отдаёт: без него карточка ломает кадр. */
export type PageDirectionItem = {
  title: string
  description: string
  image: string
  stats: PageStatItem[]
}

/** Блок `directions`: заголовок секции и карточки направлений. */
export type PageDirectionsBlock = {
  title: string
  description: string
  items: PageDirectionItem[]
}

/** Вкладка блока `tabs_points`: `html` уже прошёл `sanitizeApiHtml`. */
export type PageTabPointItem = {
  title: string
  html: string
  image: string
  points: string[]
}

/** Блок `tabs_points`: заголовок и вкладки с HTML-текстом. */
export type PageTabsPointsBlock = {
  title: string
  items: PageTabPointItem[]
}

/** Пункт блока `faq`. `answer` — HTML после `sanitizeApiHtml`. */
export type PageFaqItem = {
  question: string
  answer: string
}

/** Блок `faq`: заголовок и вопросы с ответами. */
export type PageFaqBlock = {
  title: string
  items: PageFaqItem[]
}

/**
 * Карточка блока `promo_cards` («Программа лояльности» и «Подарочные карты»).
 * В админке: `title`, `description`, `image`, `link` и необязательный «Текст кнопки».
 * Раскладку CMS не хранит — её выбирает экран, а пустой `button` закрывает текст по умолчанию.
 */
export type PagePromoCard = {
  title: string
  description: string
  image: string
  to: string
  /** «Текст кнопки»; пустая строка — сайт подставляет свой текст. */
  button: string
}

/**
 * Страница CMS: заголовок, SEO и блоки, которые уже читают готовые экраны.
 * Остальные типы блоков появятся вместе с конструктором страниц.
 */
export type PageData = {
  slug: string
  title: string
  seo: ApiSeo | null
  form: PageFormBlock | null
  /** Блок `contact_card`: контакты отдела и презентация. */
  contactCard: PageContactCardBlock | null
  mapRoute: PageMapRoute | null
  documents: PageDocument[]
  scheme: PageSchemeBlock | null
  /** Первый блок `text`: лид страницы (заголовок и вступительный текст). */
  text: PageTextBlock | null
  mediaTexts: PageMediaTextBlock[]
  awards: PageAwardsBlock | null
  hero: PageHeroBlock | null
  tariffs: PageTariffsBlock | null
  steps: PageStepsBlock | null
  benefits: PageBenefitsBlock[]
  features: PageFeaturesBlock | null
  /** Блок `stats`: цифры страницы (у «О нас» — секция дизайна). */
  stats: PageStatsBlock | null
  /** Блок `directions`: карточки направлений. */
  directions: PageDirectionsBlock | null
  tabsPoints: PageTabsPointsBlock | null
  /** Блок `faq`: вопросы и ответы. */
  faq: PageFaqBlock | null
  /** Блок `brands_marquee`: те же строки бегущей строки, что у главной. */
  brands: HomeBrandRow[]
  /** Блоки `promo_cards`: карточки лояльности и подарочных карт. */
  promoCards: PagePromoCard[]
}
