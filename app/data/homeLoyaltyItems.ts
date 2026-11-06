import type { HomeLoyaltyCard } from '#shared/types/home'

export const homeLoyaltyItems: HomeLoyaltyCard[] = [
  {
    id: 'loyalty-program',
    title: 'Программа лояльности',
    description: 'Станьте участником и получайте новые привилегии во время шопинга',
    variant: 'loyalty',
    imageSrc: '/images/home/loyalty/loyalty.png',
    imageAlt: 'Мобильное приложение программы лояльности на смартфонах',
    buttonLabel: 'Подробнее',
    to: '/loyalty',
  },
  {
    id: 'gift-cards',
    title: 'Подарочные карты',
    description: 'Подарите близким свободу выбора — карта действует во всех магазинах центра',
    variant: 'gift',
    imageSrc: '/images/home/loyalty/gift-cards.png',
    imageAlt: 'Подарочные карты торгового центра «Щёлковский»',
    buttonLabel: 'Купить',
    to: '/gift-cards',
  },
]
