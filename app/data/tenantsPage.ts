import type {
  PageContactCardBlock,
  PageData,
  PageFormBlock,
  PageHeroBlock,
  PageStatsBlock,
  PageTabsPointsBlock,
} from '#shared/types/page'
import type { TenantsTradeProfile } from '#shared/types/tenants'

/** Заголовок страницы, пока ручка `/pages/tenants` недоступна. */
export const tenantsPageTitle = 'Арендаторам'

/** Политик ещё нет: все три ссылки согласий ведут на `/rules`, как в футере. */
export const tenantsPrivacyHref = '/rules'

/** Декор карточки контактов — кадр макета, в CMS его нет. */
export const tenantsContactsDecorSrc = '/images/tenants/contacts-decor.svg'

/** Кадр героя: подставляется, пока в CMS нет картинки. */
export const tenantsHeroImage = {
  src: '/images/tenants/hero.jpg',
  alt: 'Ночной фасад торгово-развлекательного центра «Щёлковский»',
} as const

/** Варианты «Торговый профиль»: id совпадают с `LeaseTradeProfile` API. */
export const tenantsTradeProfiles: TenantsTradeProfile[] = [
  { id: 'shop', label: 'Магазин' },
  { id: 'cafe', label: 'Ресторан/Кафе' },
  { id: 'entertainment', label: 'Развлечения/Услуги' },
  { id: 'other', label: 'Другое' },
]

const tenantsHero: PageHeroBlock = {
  title: 'Арендаторам ТРЦ «Щёлковский»',
  description:
    'ТРЦ «Щёлковский» – это не просто торговый центр, а первый современный многофункциональный комплекс в Восточном административном округе, закрывающий многолетний дефицит качественных площадей для ритейла и досуга.',
  image: '',
  imageMobile: '',
  buttons: [],
  tariffs: [],
  note: '',
}

const tenantsStats: PageStatsBlock = {
  title: 'Цифры, которые говорят сами за себя',
  description:
    'Мы предлагаем арендаторам уникальную возможность стать частью востребованного пространства с гарантированным трафиком и высокой покупательской способностью аудитории.',
  image: '',
  video: '',
  items: [
    { value: '157 000 м²', label: 'Общая площадь комплекса' },
    { value: '60 000 м²', label: 'Торговая площадь' },
    { value: '>1,5 млн человек', label: 'Население в радиусе 5–10 км' },
  ],
}

const tenantsAdvantages: PageTabsPointsBlock = {
  title: 'Ключевые преимущества для бизнеса',
  items: [
    {
      title: 'Идеальная локация и транспортная доступность',
      html: '',
      image: '/images/tenants/advantages.jpg',
      points: [
        'Встроен в структуру Транспортно-пересадочного узла «Щёлковский» – естественный перехват потоков пассажиров (метро, МЦД, автобусы)',
        'Расположен в густонаселённом ВАО – второй округ Москвы по численности жителей, которые ранее были лишены современных торговых центров',
        'Близость к Щёлковскому шоссе и основным магистралям обеспечивает удобный подъезд для автомобилистов',
      ],
    },
    {
      title: 'Мощные якоря – гарантия трафика',
      html: '',
      image: '/images/about/shops.jpg',
      points: [
        'Якорные операторы и мультиплекс формируют регулярный поток посетителей в течение всего дня',
        'Сильный микс fashion, food и entertainment удерживает гостей в центре дольше',
        'Инфраструктура ТПУ усиливает ежедневный трафик в будни и выходные',
      ],
    },
    {
      title: 'Целевая аудитория с высоким потенциалом',
      html: '',
      image: '/images/about/hero.jpg',
      points: [
        'Более 1,5 млн жителей в радиусе 5–10 км с дефицитом качественного ритейла',
        'Семейная аудитория ВАО с высоким спросом на шопинг, досуг и сервисы',
        'Удобная транспортная доступность расширяет зону охвата за пределы округа',
      ],
    },
    {
      title: 'Гастрономия и развлечения – создаём полный цикл досуга',
      html: '',
      image: '/images/about/cinema.jpg',
      points: [
        'Фуд-корт, рестораны и кафе поддерживают длительное пребывание гостей',
        'Кино, спорт и детский досуг увеличивают частоту визитов всей семьи',
        'Комплексный досуговый сценарий повышает конверсию торговых операторов',
      ],
    },
  ],
}

const tenantsForm: PageFormBlock = {
  kind: 'lease',
  title: 'Присоединяйтесь к Щёлковскому',
  description: '',
}

/** Презентации в CMS пока нет: `file` пустой, кнопка скачивания не выводится. */
const tenantsContactCard: PageContactCardBlock = {
  title: 'Контакты для связи',
  phone: '+7 (499) 677-88-88',
  phoneHref: 'tel:+74996778888',
  phoneExt: '5151, 4779, 5181',
  email: 'arenda@schelkovsky-trc.ru',
  emailHref: 'mailto:arenda@schelkovsky-trc.ru',
  file: '',
  fileLabel: 'Скачать презентацию',
  fileNote: 'Вы можете скачать нашу презентацию и ознакомиться с нашим ТЦ подробнее',
}

/**
 * Ответ `/pages/tenants`, когда ручка пуста или недоступна: все секции остаются на моках.
 * Порядок блоков — как в админке: герой, цифры, преимущества, форма, контакты.
 */
export const tenantsPageApi: PageData = {
  slug: 'tenants',
  title: tenantsPageTitle,
  seo: null,
  form: tenantsForm,
  contactCard: tenantsContactCard,
  mapRoute: null,
  documents: [],
  scheme: null,
  text: null,
  mediaTexts: [],
  awards: null,
  hero: tenantsHero,
  tariffs: null,
  steps: null,
  benefits: [],
  features: null,
  tabsPoints: tenantsAdvantages,
  faq: null,
  brands: [],
  promoCards: [],
  stats: tenantsStats,
  directions: null,
}
