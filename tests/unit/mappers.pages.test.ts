import { describe, expect, it } from 'vitest'
import type { PageResponseDto } from '#shared/types/dto/pages'
import { mapPage } from '#shared/utils/mappers/pages'

const baseDto: PageResponseDto = {
  data: {
    slug: 'contacts',
    title: 'Контакты',
    blocks: [],
    seo: { title: null, description: null, keywords: null, og_image: null },
  },
}

describe('mapPage', () => {
  it('маппит title и seo, а пустой seo отдаёт null', () => {
    expect(mapPage(baseDto)).toEqual({
      slug: 'contacts',
      title: 'Контакты',
      seo: null,
      form: null,
      contactCard: null,
      mapRoute: null,
      scheme: null,
      awards: null,
      documents: [],
      text: null,
      mediaTexts: [],
      hero: null,
      tariffs: null,
      steps: null,
      benefits: [],
      features: null,
      tabsPoints: null,
      faq: null,
      brands: [],
      promoCards: [],
      stats: null,
      directions: null,
    })
  })

  it('берёт первый блок text, form и map_route, пропускает неизвестные типы', () => {
    const mapped = mapPage({
      data: {
        ...baseDto.data,
        title: ' Контакты ',
        blocks: [
          { id: 'text-0', type: 'text', data: { html: '<p>x</p>', title: 'T' } },
          {
            id: 'form-1',
            type: 'form',
            data: {
              kind: 'feedback',
              title: ' Написать нам ',
              description: ' Описание ',
            },
          },
          {
            id: 'map-1',
            type: 'map_route',
            data: {
              address: ' Москва, Щёлковское шоссе, 75 ',
              coordinates: ['37,80108', 55.810966],
              modes: [],
            },
          },
          {
            id: 'form-2',
            type: 'form',
            data: { kind: 'lease', title: 'Аренда', description: null },
          },
          { id: 'bad', type: 'form', data: { kind: 'unknown', title: 'X' } },
        ],
        seo: {
          title: 'SEO контакты',
          description: 'Описание',
          keywords: null,
          og_image: 'https://cdn.example/og.jpg',
        },
      },
    })

    expect(mapped).toEqual({
      slug: 'contacts',
      title: 'Контакты',
      seo: {
        title: 'SEO контакты',
        description: 'Описание',
        keywords: '',
        ogImage: 'https://cdn.example/og.jpg',
      },
      form: {
        kind: 'feedback',
        title: 'Написать нам',
        description: 'Описание',
      },
      contactCard: null,
      mapRoute: {
        address: 'Москва, Щёлковское шоссе, 75',
        coordinates: [37.80108, 55.810966],
      },
      scheme: null,
      awards: null,
      documents: [],
      text: { title: 'T', html: '<p>x</p>' },
      mediaTexts: [],
      hero: null,
      tariffs: null,
      steps: null,
      benefits: [],
      features: null,
      tabsPoints: null,
      faq: null,
      brands: [],
      promoCards: [],
      stats: null,
      directions: null,
    })
  })

  it('читает contact_card: телефон, почту, презентацию и собирает ссылки', () => {
    const page = mapPage({
      data: {
        ...baseDto.data,
        slug: 'tenants',
        blocks: [
          {
            id: 'contact-0',
            type: 'contact_card',
            data: {
              title: ' Контакты для связи ',
              phone: ' +7 (499) 677-88-88 ',
              phone_ext: ' 5151, 4779 ',
              email: ' arenda@schelkovsky-trc.ru ',
              file: 'https://cdn.example/presentation.pdf',
              file_label: ' Скачать презентацию ',
              file_note: ' Презентация ТРЦ ',
            },
          },
          {
            id: 'contact-1',
            type: 'contact_card',
            data: { title: 'Второй', phone: '', email: '' },
          },
        ],
      },
    })

    expect(page.contactCard).toEqual({
      title: 'Контакты для связи',
      phone: '+7 (499) 677-88-88',
      phoneHref: 'tel:+74996778888',
      phoneExt: '5151, 4779',
      email: 'arenda@schelkovsky-trc.ru',
      emailHref: 'mailto:arenda@schelkovsky-trc.ru',
      file: 'https://cdn.example/presentation.pdf',
      fileLabel: 'Скачать презентацию',
      fileNote: 'Презентация ТРЦ',
    })
  })

  it('не ссылается на кривой email и список номеров, а без контактов блок пропускает', () => {
    const page = mapPage({
      data: {
        ...baseDto.data,
        slug: 'tenants',
        blocks: [
          {
            id: 'contact-0',
            type: 'contact_card',
            data: {
              phone: '+7 (499) 677-88-88, +7 (499) 677-88-89',
              email: 'not-an-email',
              file: '#',
            },
          },
        ],
      },
    })

    expect(page.contactCard).toEqual({
      title: '',
      phone: '+7 (499) 677-88-88, +7 (499) 677-88-89',
      phoneHref: '',
      phoneExt: '',
      email: 'not-an-email',
      emailHref: '',
      file: '',
      fileLabel: '',
      fileNote: '',
    })

    const empty = mapPage({
      data: {
        ...baseDto.data,
        blocks: [{ id: 'contact-0', type: 'contact_card', data: { title: 'Пусто' } }],
      },
    })

    expect(empty.contactCard).toBeNull()
  })

  it('берёт первый блок text и очищает html, а пустой пропускает', () => {
    const page = mapPage({
      data: {
        ...baseDto.data,
        slug: 'about',
        blocks: [
          {
            id: 'text-0',
            type: 'text',
            data: { title: ' Лид ', html: '<p>Текст<script>alert(1)</script></p>' },
          },
          { id: 'text-1', type: 'text', data: { title: 'Второй', html: '<p>Другой</p>' } },
        ],
      },
    })

    expect(page.text).toEqual({ title: 'Лид', html: '<p>Текст</p>' })

    const empty = mapPage({
      data: {
        ...baseDto.data,
        blocks: [{ id: 'text-0', type: 'text', data: { title: ' ', html: '' } }],
      },
    })

    expect(empty.text).toBeNull()
  })

  it('берёт items блока documents и не читает ссылки из text', () => {
    const directory = mapPage({
      data: {
        ...baseDto.data,
        slug: 'rules',
        blocks: [
          {
            id: 'docs-0',
            type: 'documents',
            data: {
              title: 'Правила',
              items: [
                { title: ' Посещение ', url: 'https://cdn.example/visit.pdf' },
                { title: '', url: 'https://cdn.example/empty.pdf' },
                { title: 'Без файла', url: '#' },
              ],
            },
          },
          {
            id: 'text-0',
            type: 'text',
            data: {
              html: '<a href="https://cdn.example/old.pdf">Старая ссылка</a>',
            },
          },
        ],
      },
    })

    expect(directory.documents).toEqual([
      { title: 'Посещение', url: 'https://cdn.example/visit.pdf' },
    ])

    const fromText = mapPage({
      data: {
        ...baseDto.data,
        slug: 'rules',
        blocks: [
          {
            id: 'text-0',
            type: 'text',
            data: {
              html: '<p><a title="x" href="https://cdn.example/a.pdf" target="_blank">Правила &laquo;А&raquo;</a></p>',
            },
          },
        ],
      },
    })

    expect(fromText.documents).toEqual([])
  })

  it('берёт уровни блока scheme и оставляет пустую картинку пустой', () => {
    const page = mapPage({
      data: {
        ...baseDto.data,
        slug: 'parking',
        blocks: [
          {
            id: 'scheme-0',
            type: 'scheme',
            data: {
              title: ' Схема парковки ',
              caption: ' Наша парковка разделена на цветовые зоны. ',
              levels: [
                { label: '-2', image: null },
                { label: ' -3 ', image: 'https://cdn.example/floor-3.png' },
                { label: '', image: 'https://cdn.example/no-label.png' },
                { label: '-4', image: 'javascript:alert(1)' },
              ],
            },
          },
          {
            id: 'scheme-1',
            type: 'scheme',
            data: { title: 'Второй блок', caption: null, levels: [{ label: '-5', image: null }] },
          },
        ],
      },
    })

    expect(page.scheme).toEqual({
      title: 'Схема парковки',
      caption: 'Наша парковка разделена на цветовые зоны.',
      levels: [
        { label: '-2', image: '' },
        { label: '-3', image: 'https://cdn.example/floor-3.png' },
        { label: '-4', image: '' },
      ],
    })
  })

  it('пропускает scheme без уровней', () => {
    const page = mapPage({
      data: {
        ...baseDto.data,
        blocks: [{ id: 'scheme-0', type: 'scheme', data: { title: 'Схема', levels: [] } }],
      },
    })

    expect(page.scheme).toBeNull()
  })

  it('читает все блоки media_text, чистит HTML и нормализует сторону картинки', () => {
    const page = mapPage({
      data: {
        ...baseDto.data,
        blocks: [
          {
            id: 'media-0',
            type: 'media_text',
            data: {
              title: ' Станции заряда ',
              html: '<p style="color:#76838f">Зарядка <script>alert(1)</script>на -2 этаже</p>',
              image: '/images/parking/charge.jpg',
              image_position: 'right',
            },
          },
          {
            id: 'media-1',
            type: 'media_text',
            data: {
              title: 'Слева по умолчанию',
              html: '<p>Текст</p>',
              image: 'https://cdn.example/fuel.webp',
              image_position: 'center',
            },
          },
          {
            id: 'media-2',
            type: 'media_text',
            data: { title: '', html: '', image: '/images/parking/empty.webp' },
          },
        ],
      },
    })

    expect(page.mediaTexts).toEqual([
      {
        title: 'Станции заряда',
        html: '<p>Зарядка на -2 этаже</p>',
        image: '/images/parking/charge.jpg',
        imagePosition: 'right',
      },
      {
        title: 'Слева по умолчанию',
        html: '<p>Текст</p>',
        image: 'https://cdn.example/fuel.webp',
        imagePosition: 'left',
      },
    ])
  })

  it('берёт награды из блока awards в формате карточек /awards', () => {
    const page = mapPage({
      data: {
        ...baseDto.data,
        slug: 'responsibility',
        blocks: [
          {
            id: 'awards-0',
            type: 'awards',
            data: {
              title: ' Награды и социальные активности ',
              items: [
                { slug: 'cre', title: 'CRE Awards', date: '2024-06-26', url: '/awards/cre' },
                { slug: '', title: 'Без slug', date: null },
                { slug: 'no-date', title: 'Без даты', date: null },
              ],
            },
          },
        ],
      },
    })

    expect(page.awards).toEqual({
      title: 'Награды и социальные активности',
      items: [
        { id: 'cre', title: 'CRE Awards', date: '26.06.2024', dateIso: '2024-06-26' },
        { id: 'no-date', title: 'Без даты', date: '', dateIso: '' },
      ],
    })
  })

  it('не выводит блок awards с пустым списком', () => {
    const page = mapPage({
      data: {
        ...baseDto.data,
        blocks: [{ id: 'awards-0', type: 'awards', data: { title: 'Награды', items: [] } }],
      },
    })

    expect(page.awards).toBeNull()
  })

  it('читает hero: кнопки, тарифы и сноски с переносами строк', () => {
    const page = mapPage({
      data: {
        ...baseDto.data,
        slug: 'parking',
        blocks: [
          {
            id: 'hero-0',
            type: 'hero',
            data: {
              title: ' Парковка ',
              description: ' Въезд по картам ',
              image: null,
              image_mobile: ' https://cdn.example/hero-mobile.jpg ',
              buttons: [
                { label: ' Правила парковки ', url: '/rules' },
                { label: '', url: '/empty' },
                { label: 'Внешняя', url: 'https://example.invalid/rules' },
                { label: 'Битая', url: 'javascript:alert(1)' },
              ],
              tariffs: [
                { label: ' Первые 2 часа** ', price: ' 100 руб. ' },
                { label: '', price: '' },
              ],
              note: 'Сноска 1\nСноска 2',
            },
          },
          {
            id: 'hero-1',
            type: 'hero',
            data: { title: 'Второй герой' },
          },
        ],
      },
    })

    expect(page.hero).toEqual({
      title: 'Парковка',
      description: 'Въезд по картам',
      image: '',
      imageMobile: 'https://cdn.example/hero-mobile.jpg',
      buttons: [
        { label: 'Правила парковки', url: '/rules' },
        { label: 'Внешняя', url: 'https://example.invalid/rules' },
      ],
      tariffs: [{ label: 'Первые 2 часа**', price: '100 руб.' }],
      note: 'Сноска 1\nСноска 2',
    })
  })

  it('читает stats и directions и пропускает пустые блоки и карточку без картинки', () => {
    const page = mapPage({
      data: {
        ...baseDto.data,
        slug: 'about',
        blocks: [
          {
            id: 'stats-0',
            type: 'stats',
            data: {
              title: ' Дизайн ',
              description: ' Бюро ',
              image: 'https://cdn.example/poster.jpg',
              video: null,
              items: [
                { value: ' 60 000 м² ', label: ' торговая площадь ' },
                { value: '', label: '' },
              ],
            },
          },
          { id: 'stats-1', type: 'stats', data: { title: 'Второй' } },
          {
            id: 'directions-0',
            type: 'directions',
            data: {
              title: ' Направления ',
              description: ' Для семьи ',
              items: [
                {
                  title: ' Кинотеатр ',
                  description: ' Мультиплекс ',
                  image: 'https://cdn.example/cinema.jpg',
                  stats: [{ value: ' 8 ', label: ' залов ' }],
                },
                { title: 'Без картинки', description: 'Пропуск', image: null, stats: [] },
              ],
            },
          },
        ],
      },
    })

    expect(page.stats).toEqual({
      title: 'Дизайн',
      description: 'Бюро',
      image: 'https://cdn.example/poster.jpg',
      video: '',
      items: [{ value: '60 000 м²', label: 'торговая площадь' }],
    })
    expect(page.directions).toEqual({
      title: 'Направления',
      description: 'Для семьи',
      items: [
        {
          title: 'Кинотеатр',
          description: 'Мультиплекс',
          image: 'https://cdn.example/cinema.jpg',
          stats: [{ value: '8', label: 'залов' }],
        },
      ],
    })
  })

  it('не выводит пустые блоки stats и directions', () => {
    const page = mapPage({
      data: {
        ...baseDto.data,
        blocks: [
          { id: 'stats-0', type: 'stats', data: { items: [] } },
          { id: 'directions-0', type: 'directions', data: { items: [{ title: 'Без картинки' }] } },
        ],
      },
    })

    expect(page.stats).toBeNull()
    expect(page.directions).toBeNull()
  })

  it('читает tariffs: карточки абонементов и примечание после очистки HTML', () => {
    const page = mapPage({
      data: {
        ...baseDto.data,
        slug: 'parking',
        blocks: [
          {
            id: 'tariffs-0',
            type: 'tariffs',
            data: {
              title: ' Абонемент ',
              description: ' Новые условия ',
              items: [
                {
                  label: ' Автомобили ',
                  price: ' 15 000 ',
                  unit: ' руб./месяц ',
                  image: null,
                },
                { label: '', price: '', unit: '', image: null },
              ],
              note: '<p>Звоните <strong>по телефону</strong><script>bad()</script></p>',
            },
          },
        ],
      },
    })

    expect(page.tariffs).toEqual({
      title: 'Абонемент',
      description: 'Новые условия',
      items: [{ label: 'Автомобили', price: '15 000', unit: 'руб./месяц', image: '' }],
      note: '<p>Звоните <strong>по телефону</strong></p>',
    })
  })

  it('читает steps: описание, подпись списка и шаги', () => {
    const page = mapPage({
      data: {
        ...baseDto.data,
        blocks: [
          {
            id: 'steps-0',
            type: 'steps',
            data: {
              title: ' Дарим бесплатную парковку ',
              description: ' Парковка бесплатна до конца дня. ',
              items_title: ' Условия ',
              items: [
                {
                  number: ' 01 ',
                  title: ' Совершите покупку ',
                  text: null,
                  image: '/images/parking/receipt.webp',
                },
                { number: '', title: '', text: '' },
              ],
            },
          },
        ],
      },
    })

    expect(page.steps).toEqual({
      title: 'Дарим бесплатную парковку',
      description: 'Парковка бесплатна до конца дня.',
      itemsTitle: 'Условия',
      items: [
        {
          number: '01',
          title: 'Совершите покупку',
          text: '',
          image: '/images/parking/receipt.webp',
        },
      ],
    })
  })

  it('собирает все блоки benefits, сохраняя группу без заголовка', () => {
    const page = mapPage({
      data: {
        ...baseDto.data,
        slug: 'parking',
        blocks: [
          {
            id: 'benefits-0',
            type: 'benefits',
            data: {
              title: ' Льготы ',
              groups: [
                {
                  title: ' Для многодетной семьи ',
                  description: null,
                  rates: [
                    { label: 'Первые 3 ч', value: 'Бесплатно' },
                    { label: '', value: '' },
                  ],
                  notes: [' Валидация на стойке ', ''],
                },
                { title: null, description: '', rates: [], notes: [] },
              ],
            },
          },
          {
            id: 'benefits-1',
            type: 'benefits',
            data: {
              title: 'Специальные условия',
              groups: [
                {
                  title: null,
                  description: ' Для посетителей МФЦ ',
                  rates: [{ label: 'Первые 3 ч', value: 'Бесплатно' }],
                  notes: ['Валидация при выезде'],
                },
              ],
            },
          },
          { id: 'benefits-empty', type: 'benefits', data: { title: 'Пусто', groups: [] } },
        ],
      },
    })

    expect(page.benefits).toEqual([
      {
        title: 'Льготы',
        groups: [
          {
            title: 'Для многодетной семьи',
            description: '',
            rates: [{ label: 'Первые 3 ч', value: 'Бесплатно' }],
            notes: ['Валидация на стойке'],
          },
        ],
      },
      {
        title: 'Специальные условия',
        groups: [
          {
            title: '',
            description: 'Для посетителей МФЦ',
            rates: [{ label: 'Первые 3 ч', value: 'Бесплатно' }],
            notes: ['Валидация при выезде'],
          },
        ],
      },
    ])
  })

  it('читает features: постер, описание и иконку из загрузки, сохраняя старый icon', () => {
    const page = mapPage({
      data: {
        ...baseDto.data,
        blocks: [
          {
            id: 'features-0',
            type: 'features',
            data: {
              title: ' Комфорт для всех ',
              description: ' Доступная среда ',
              image: ' https://cdn.example/promo.webp ',
              items: [
                {
                  title: ' Доступная среда ',
                  text: ' Пандусы и лифты ',
                  image: '/images/responsibility/icon-access.svg',
                  icon: 'access',
                },
                { title: '', text: '', image: null },
              ],
            },
          },
        ],
      },
    })

    expect(page.features).toEqual({
      title: 'Комфорт для всех',
      description: 'Доступная среда',
      image: 'https://cdn.example/promo.webp',
      items: [
        {
          title: 'Доступная среда',
          text: 'Пандусы и лифты',
          image: '/images/responsibility/icon-access.svg',
          icon: 'access',
        },
      ],
    })
  })

  it('читает tabs_points: HTML вкладки после очистки и картинку', () => {
    const page = mapPage({
      data: {
        ...baseDto.data,
        blocks: [
          {
            id: 'tabs-0',
            type: 'tabs_points',
            data: {
              title: ' Социальные инициативы ',
              items: [
                {
                  title: ' Среда для маломобильных граждан ',
                  html: '<p style="color:#76838f">Пандусы<script>bad()</script></p>',
                  image: '/images/responsibility/initiative.jpg',
                  points: [' Пункт ', ''],
                },
                { title: '', html: '<p>Без заголовка</p>' },
              ],
            },
          },
        ],
      },
    })

    expect(page.tabsPoints).toEqual({
      title: 'Социальные инициативы',
      items: [
        {
          title: 'Среда для маломобильных граждан',
          html: '<p>Пандусы</p>',
          image: '/images/responsibility/initiative.jpg',
          points: ['Пункт'],
        },
      ],
    })
  })

  it('не выводит новые блоки без содержимого', () => {
    const page = mapPage({
      data: {
        ...baseDto.data,
        blocks: [
          { id: 'hero-0', type: 'hero', data: {} },
          { id: 'tariffs-0', type: 'tariffs', data: { items: [] } },
          { id: 'steps-0', type: 'steps', data: { items: [] } },
          { id: 'benefits-0', type: 'benefits', data: { groups: [] } },
          { id: 'features-0', type: 'features', data: { items: [] } },
          { id: 'tabs-0', type: 'tabs_points', data: { items: [{ title: '' }] } },
          { id: 'brands-0', type: 'brands_marquee', data: { items: [] } },
          { id: 'promo-0', type: 'promo_cards', data: { items: [] } },
        ],
      },
    })

    expect(page.hero).toBeNull()
    expect(page.tariffs).toBeNull()
    expect(page.steps).toBeNull()
    expect(page.benefits).toEqual([])
    expect(page.features).toBeNull()
    expect(page.tabsPoints).toBeNull()
    expect(page.brands).toEqual([])
    expect(page.promoCards).toEqual([])
  })

  it('делит бренды бегущей строки на две строки, как на главной', () => {
    const page = mapPage({
      data: {
        ...baseDto.data,
        slug: 'about',
        blocks: [
          {
            id: 'brands-0',
            type: 'brands_marquee',
            data: {
              items: [
                { slug: 'a', name: ' Acoola ', image: '/images/a.png', url: '/shops/a' },
                { slug: 'b', name: 'Befree', logo: '/images/b.png' },
                { slug: 'c', name: 'COLIN’S', image: 'https://cdn.example/c.png' },
                { slug: '', name: 'Без slug', image: '/images/d.png' },
              ],
            },
          },
          {
            id: 'brands-1',
            type: 'brands_marquee',
            data: { items: [{ slug: 'e', name: 'EKONIKA', image: '/images/e.png' }] },
          },
        ],
      },
    })

    expect(page.brands).toEqual([
      {
        id: 'top',
        direction: 'rtl',
        items: [
          {
            id: 'a',
            name: 'Acoola',
            imageSrc: '/images/a.png',
            imageAlt: '',
            shape: 'squircle',
            to: '/shops/a',
          },
        ],
      },
      {
        id: 'bottom',
        direction: 'ltr',
        items: [
          { id: 'b', name: 'Befree', imageSrc: '/images/b.png', imageAlt: '', shape: 'circle' },
          {
            id: 'c',
            name: 'COLIN’S',
            imageSrc: 'https://cdn.example/c.png',
            imageAlt: '',
            shape: 'squircle',
          },
        ],
      },
    ])
  })

  it('читает карточки promo_cards: ссылку из link и url, пропускает карточку без картинки', () => {
    const page = mapPage({
      data: {
        ...baseDto.data,
        slug: 'about',
        blocks: [
          {
            id: 'promo-0',
            type: 'promo_cards',
            data: {
              items: [
                {
                  title: ' Программа лояльности ',
                  description: ' Привилегии ',
                  image: 'https://cdn.example/loyalty.png',
                  link: '/loyalty',
                  button: ' Участвовать ',
                },
                {
                  title: 'Подарочные карты',
                  description: null,
                  image: 'https://cdn.example/gift.png',
                  url: '/gift-cards',
                  button: null,
                },
                { title: 'Без картинки', description: 'Текст', image: null, link: '/x' },
                { title: '', description: '', image: 'https://cdn.example/y.png' },
                {
                  title: 'Внешняя ссылка',
                  description: '',
                  image: 'https://cdn.example/z.png',
                  link: 'https://example.invalid/x',
                },
              ],
            },
          },
        ],
      },
    })

    expect(page.promoCards).toEqual([
      {
        title: 'Программа лояльности',
        description: 'Привилегии',
        image: 'https://cdn.example/loyalty.png',
        to: '/loyalty',
        button: 'Участвовать',
      },
      {
        title: 'Подарочные карты',
        description: '',
        image: 'https://cdn.example/gift.png',
        to: '/gift-cards',
        button: '',
      },
      {
        title: 'Внешняя ссылка',
        description: '',
        image: 'https://cdn.example/z.png',
        to: '',
        button: '',
      },
    ])
  })

  it('читает блок faq: чистит HTML ответа и пропускает пункты без вопроса или ответа', () => {
    const page = mapPage({
      data: {
        ...baseDto.data,
        slug: 'gift-cards',
        blocks: [
          {
            id: 'faq-0',
            type: 'faq',
            data: {
              title: ' Ответы на вопросы ',
              items: [
                {
                  question: ' Срок действия карты? ',
                  answer: '<p>Указан на лицевой стороне<script>bad()</script></p>',
                },
                { question: 'Без ответа', answer: '   ' },
                { question: '', answer: '<p>Без вопроса</p>' },
                { question: 'Как узнать баланс?', answer: '<p>В онлайн-кабинете банка</p>' },
              ],
            },
          },
          {
            id: 'faq-1',
            type: 'faq',
            data: {
              title: 'Второй блок',
              items: [{ question: 'Кто может использовать карту?', answer: '<p>Любой</p>' }],
            },
          },
        ],
      },
    })

    expect(page.faq).toEqual({
      title: 'Ответы на вопросы',
      items: [
        { question: 'Срок действия карты?', answer: '<p>Указан на лицевой стороне</p>' },
        { question: 'Как узнать баланс?', answer: '<p>В онлайн-кабинете банка</p>' },
      ],
    })
  })

  it('не выводит faq без валидных пунктов', () => {
    const page = mapPage({
      data: {
        ...baseDto.data,
        blocks: [{ id: 'faq-0', type: 'faq', data: { title: 'Вопросы', items: [{ answer: '' }] } }],
      },
    })

    expect(page.faq).toBeNull()
  })
})
