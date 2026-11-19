import type { HomeLoyaltyCard, HomeLoyaltyCardVariant } from '#shared/types/home'
import { resolveAlt } from '#shared/utils/resolveAlt'

/**
 * Данные промо-карточки в том виде, в каком их отдают оба источника: `promo_cards[]` главной
 * (`GET /home`) и блок `promo_cards` конструктора страниц. Разбор сырого ответа — в мапперах,
 * здесь только общая склейка карточки экрана.
 */
type PromoCardFields = {
  title: string
  description: string
  image: string
  to: string
  /** «Текст кнопки» из админки; пустая строка — сайт подставляет свой (`promoCardButtonLabel`). */
  button: string
}

/**
 * Текст кнопки по умолчанию: в админке поле необязательное («Если пусто, сайт подставит свой
 * текст»). Свой текст у каждой карточки — композиции блока разные, CTA тоже.
 */
const DEFAULT_BUTTON_LABEL: Record<HomeLoyaltyCardVariant, string> = {
  loyalty: 'Подробнее',
  gift: 'Купить',
}

/**
 * Раскладка карточки: варианта в админке нет, поэтому его выбирает ссылка — у программы
 * лояльности своя композиция иллюстрации, остальное считается подарочными картами.
 */
function promoCardVariant(to: string): HomeLoyaltyCardVariant {
  return /^\/loyalty(?:[/?#]|$)/.test(to) ? 'loyalty' : 'gift'
}

/** Текст кнопки: значение из CMS, а при пустом поле — текст сайта для этого варианта. */
function promoCardButtonLabel(button: string, variant: HomeLoyaltyCardVariant): string {
  return button || DEFAULT_BUTTON_LABEL[variant]
}

/** Карточка промо → карточка блока лояльности: общая сборка главной и конструктора страниц. */
export function toHomeLoyaltyCard(card: PromoCardFields, index: number): HomeLoyaltyCard {
  const variant = promoCardVariant(card.to)

  return {
    id: `promo-${index}`,
    title: card.title,
    description: card.description,
    variant,
    imageSrc: card.image,
    imageAlt: resolveAlt(card.title),
    buttonLabel: promoCardButtonLabel(card.button, variant),
    ...(card.to ? { to: card.to } : {}),
  }
}
