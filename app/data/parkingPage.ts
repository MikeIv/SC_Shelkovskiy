import type {
  PageBenefitGroup,
  PageBenefitsBlock,
  PageData,
  PageHeroBlock,
  PageMediaTextBlock,
  PageSchemeBlock,
  PageStepsBlock,
  PageTariffsBlock,
} from '#shared/types/page'

/** Временные данные до контракта API. */
export const parkingInfo = {
  title: 'Парковка',
  description:
    'Въезд и выезд на территорию подземного многоуровневого паркинга торгово-развлекательного центра «Щёлковский» осуществляется только по парковочным картам* по следующим тарифам:',
  notes:
    '* Штраф за утерю парковочной карты 500 рублей.\n** Первые 15 минут бесплатно (на посадку/высадку пассажиров), но если Вы находитесь в ТРЦ большее количество времени, то отсчёт времени паркинга начинается с времени заезда.',
  rulesLabel: 'Правила парковки',
  rulesHref: '/rules',
  imageSrc: '/images/parking/hero.jpg',
  imageAlt: 'Подземная парковка ТРЦ «Щёлковский»',
  /** Карта этажа: подставляется уровням схемы, пока в CMS нет их картинок. */
  mapSrc: '/images/parking/map.webp',
} as const

export const parkingTariffs = [
  {
    id: 'first-two-hours',
    label: 'Первые 2 часа**',
    price: '100 руб.',
  },
  {
    id: 'each-next-hour',
    label: '3-й и каждый последующий',
    price: '100 руб./час',
  },
]

export const parkingPassSection = {
  title: 'Абонемент на парковку в ТРЦ Щёлковский',
  description:
    'С 01 февраля 2026 года можно приобрести абонемент на подземную парковку в ТРЦ Щёлковский для автомобилей и мотоциклов на новых условиях.',
  contact:
    'Для приобретения абонемента обращайтесь на стойку информации на 1 этаже или по телефону',
  phone: '+7 (495) 677-44-44',
} as const

export const parkingBenefitGroups = [
  {
    id: 'large-family',
    title: 'Для многодетной семьи',
    rates: [
      { label: 'Первые 3 ч', value: 'Бесплатно' },
      { label: '4-й и каждый последующий', value: '100 руб./час' },
    ],
    note: 'Валидация (обнуление) парковочного талона производится на стойке информации при предъявлении соответствующего документа.',
  },
  {
    id: 'veterans',
    title: 'Для ветеранов ВОВ и инвалидов',
    rates: [
      {
        label: 'В часы работы ТРЦ «Щёлковский»',
        value: 'Бесплатно',
      },
    ],
    note: 'Валидация (обнуление) парковочного талона производится при предъявлении соответствующего документа при выезде с парковки.',
  },
] as const

export const parkingSpecial = {
  id: 'special',
  title: 'Специальные условия',
  description:
    'Для посетителей МФЦ «МОИ ДОКУМЕНТЫ», которые ставят транспортное средство на учёт, фитнес-клуба World Class, КИНООККО, автомойки 13 Detailing и детского клуба Joki Joya, действуют специальные условия:',
  rates: [
    { label: 'Первые 3 ч', value: 'Бесплатно' },
    { label: '4-й и каждый последующий', value: '100 руб./час' },
  ],
  notes: [
    'Валидация (обнуление) парковочного талона производится непосредственно в World Class, КИНООККО, 13 Detailing, Joki Joya.',
    'Валидация (обнуление) парковочного талона для посетителей МФЦ «МОИ ДОКУМЕНТЫ», которые ставят транспортное средство на учёт, производится на стойке информации на 1 этаже.',
  ],
} as const

/**
 * Мок блока `scheme`: этажи парковки с одной картой из `parkingInfo`.
 * Нужен, когда ручка `/pages/parking` недоступна, — переключатель этажей остаётся рабочим.
 */
export const parkingScheme: PageSchemeBlock = {
  title: 'Схема парковки',
  caption: '',
  levels: ['-2', '-3', '-4'].map((label) => ({ label, image: parkingInfo.mapSrc })),
}

const parkingHero: PageHeroBlock = {
  title: parkingInfo.title,
  description: parkingInfo.description,
  image: '',
  imageMobile: '',
  buttons: [{ label: parkingInfo.rulesLabel, url: parkingInfo.rulesHref }],
  tariffs: parkingTariffs.map(({ label, price }) => ({ label, price })),
  note: parkingInfo.notes,
}

const parkingChargeMedia: PageMediaTextBlock = {
  title: 'Cтанции заряда для электромобилей',
  html: '<p>Парковка ТРЦ «Щёлковский» оборудована бесплатными станциями заряда для электромобилей. Они расположены на -2 этаже. Зона для зарядки выделена специальными световыми коробами, а также слоганом – «Время зарядиться!». При необходимости кабель для зарядки предоставляется.</p><p>Пока ваша машина заряжается, у вас есть возможность совершить покупки, сходить в кино или приятно провести время в одном из ресторанов «Щёлковского».</p>',
  image: '/images/parking/charge.jpg',
  imagePosition: 'left',
}

const parkingStepsBlock: PageStepsBlock = {
  title: 'Дарим бесплатную парковку в ТРЦ «Щёлковский»',
  description:
    'Для гостей ТРЦ «Щёлковский» при совершении покупок в торгово-развлекательном центре на сумму от 10 000 рублей в одном чеке – парковка бесплатная до конца дня.',
  itemsTitle: 'Условия',
  items: [
    {
      number: '01',
      title: '',
      text: 'Совершите покупку на сумму от 10 000 рублей в одном из магазинов ТРЦ «Щёлковский»;',
      image: '',
    },
    {
      number: '02',
      title: '',
      text: 'Предъявите чек* и парковочную карту на стойке информации в часы работы ТРЦ.',
      image: '',
    },
  ],
}

const parkingTariffsBlock: PageTariffsBlock = {
  title: parkingPassSection.title,
  description: parkingPassSection.description,
  items: [
    { label: 'Автомобили', price: '15 000', unit: 'руб./месяц', image: '' },
    { label: 'Мотоциклы', price: '8 000', unit: 'руб./месяц', image: '' },
  ],
  note: `<p>${parkingPassSection.contact} ${parkingPassSection.phone}</p>`,
}

const parkingBenefits: PageBenefitsBlock[] = [
  {
    title: 'Льготы',
    groups: parkingBenefitGroups.map((group): PageBenefitGroup => ({
      title: group.title,
      description: '',
      rates: group.rates.map((rate) => ({ label: rate.label, value: rate.value })),
      notes: [group.note],
    })),
  },
  {
    title: parkingSpecial.title,
    groups: [
      {
        title: '',
        description: parkingSpecial.description,
        rates: parkingSpecial.rates.map((rate) => ({ label: rate.label, value: rate.value })),
        notes: [...parkingSpecial.notes],
      },
    ],
  },
]

/**
 * Ответ `/pages/parking`, когда ручка пуста или недоступна: секции остаются на моках,
 * а схема — на карте этажа из `parkingInfo`.
 */
export const parkingPageApi: PageData = {
  slug: 'parking',
  title: parkingInfo.title,
  seo: null,
  form: null,
  contactCard: null,
  mapRoute: null,
  documents: [],
  scheme: parkingScheme,
  text: null,
  mediaTexts: [parkingChargeMedia],
  awards: null,
  hero: parkingHero,
  tariffs: parkingTariffsBlock,
  steps: parkingStepsBlock,
  benefits: parkingBenefits,
  features: null,
  tabsPoints: null,
  faq: null,
  brands: [],
  promoCards: [],
  stats: null,
  directions: null,
}
