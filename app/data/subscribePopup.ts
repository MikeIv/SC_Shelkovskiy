import type { SubscribePopupContent } from '#shared/types/subscribePopup'

/** Мок попапа «Узнай первым»: показываем, пока в админке пустой `cta_max`. */
export const subscribePopup = {
  title: 'Узнай первым',
  description: 'Скидки, тренды, новые коллекции',
  ctaLabel: 'Подписаться на MAX',
  ctaHref: 'https://max.ru',
  imageSrc: '/images/layout/subscribe-max.webp',
  imageAlt: 'Подписывайся на MAX',
} as const satisfies SubscribePopupContent
