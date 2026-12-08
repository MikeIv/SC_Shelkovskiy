import { describe, expect, it } from 'vitest'
import type { HomeResponseDto, HomeSlideDto } from '#shared/types/dto/home'
import {
  mapHomeBrands,
  mapHomeCategories,
  mapHomeFeed,
  mapHomeGallery,
  mapHomeIntroSlides,
  mapHomePromoCards,
} from '#shared/utils/mappers/home'

function homeDto(slides: unknown[]): HomeResponseDto {
  return {
    data: {
      slides: slides as HomeSlideDto[],
      feed: [],
      brands: [],
      categories: [],
      gallery: [],
      video_url: null,
    },
  }
}

const fullSlide: HomeSlideDto = {
  id: 472,
  title: 'Русалочка. Тайна морских глубин',
  description: '  Интерактивный спектакль  ',
  image: '  /images/home/intro-1.png  ',
  image_mobile: '  /images/home/intro-1-mobile.jpg  ',
  video: 'https://example.invalid/video.mp4',
  url: '/events/rusalochka',
}

describe('mapHomeIntroSlides', () => {
  it('маппит слайд в UI-тип и обрезает пробелы', () => {
    expect(mapHomeIntroSlides(homeDto([fullSlide]))).toEqual([
      {
        id: '472',
        title: 'Русалочка. Тайна морских глубин',
        description: 'Интерактивный спектакль',
        imageSrc: '/images/home/intro-1.png',
        imageSrcMobile: '/images/home/intro-1-mobile.jpg',
        imageAlt: 'Русалочка. Тайна морских глубин',
        to: '/events/rusalochka',
      },
    ])
  })

  it('не тащит в UI-тип поле video (вне scope волны 0)', () => {
    const [slide] = mapHomeIntroSlides(homeDto([fullSlide]))

    expect(slide).not.toHaveProperty('video')
  })

  it('полный URL из админки становится внешней ссылкой', () => {
    const [slide] = mapHomeIntroSlides(
      homeDto([{ ...fullSlide, url: '  https://example.invalid/events  ' }]),
    )

    expect(slide).toMatchObject({ to: 'https://example.invalid/events', external: true })
  })

  it('без url или с протокол-относительным адресом ссылки нет', () => {
    expect(mapHomeIntroSlides(homeDto([{ ...fullSlide, url: null }]))[0]).not.toHaveProperty('to')
    expect(mapHomeIntroSlides(homeDto([{ ...fullSlide, url: '  ' }]))[0]).not.toHaveProperty('to')
    expect(
      mapHomeIntroSlides(homeDto([{ ...fullSlide, url: '//example.invalid' }]))[0],
    ).not.toHaveProperty('to')
  })

  it('null в title и description даёт пустой заголовок и декоративный alt', () => {
    const [slide] = mapHomeIntroSlides(homeDto([{ ...fullSlide, title: null, description: null }]))

    expect(slide).toMatchObject({ title: '', imageAlt: '' })
    expect(slide).not.toHaveProperty('description')
  })

  it('без image_mobile не добавляет портретный кадр', () => {
    const [slide] = mapHomeIntroSlides(homeDto([{ ...fullSlide, image_mobile: null }]))

    expect(slide).not.toHaveProperty('imageSrcMobile')
  })

  it('отбрасывает слайды без картинки или с пустой строкой', () => {
    const slides = mapHomeIntroSlides(
      homeDto([
        { ...fullSlide, image: undefined },
        { ...fullSlide, id: 1, image: '   ' },
        { ...fullSlide, id: 2, image: null },
        fullSlide,
      ]),
    )

    expect(slides.map((slide) => slide.id)).toEqual(['472'])
  })

  it('пустой список слайдов — пустой результат', () => {
    expect(mapHomeIntroSlides(homeDto([]))).toEqual([])
  })

  it('числовой id превращается в строку', () => {
    const [slide] = mapHomeIntroSlides(homeDto([{ ...fullSlide, id: 7 }]))

    expect(slide.id).toBe('7')
    expect(typeof slide.id).toBe('string')
  })

  it('theme light, dark и mix попадают в UI-тип, null — поле не добавляется', () => {
    const [lightSlide] = mapHomeIntroSlides(homeDto([{ ...fullSlide, theme: 'light' }]))
    const [darkSlide] = mapHomeIntroSlides(homeDto([{ ...fullSlide, id: 2, theme: 'dark' }]))
    const [mixSlide] = mapHomeIntroSlides(homeDto([{ ...fullSlide, id: 4, theme: 'mix' }]))
    const [unsetSlide] = mapHomeIntroSlides(homeDto([{ ...fullSlide, id: 3, theme: null }]))

    expect(lightSlide?.theme).toBe('light')
    expect(darkSlide?.theme).toBe('dark')
    expect(mixSlide?.theme).toBe('mix')
    expect(unsetSlide).not.toHaveProperty('theme')
  })
})

describe('mapHomeFeed', () => {
  it('акцию показывает сроком «до …», новость — датой без года', () => {
    const cards = mapHomeFeed([
      {
        type: 'action',
        slug: 'linzmaster',
        title: 'Диагностика',
        image: '/storage/promo.jpg',
        date: '2026-10-01',
        period: { from: '2026-10-01', to: '2026-10-31' },
        source: { kind: 'tenant', name: 'ЛИНЗМАСТЕР', slug: 'linzmaster' },
        url: '/news/linzmaster',
      },
      {
        type: 'news',
        slug: 'balabala',
        title: 'Коллекция',
        image: null,
        date: '2026-09-30',
        period: null,
        source: { kind: 'mall', name: 'ТРЦ «Щёлковский»' },
        url: '/news/balabala',
      },
    ])

    expect(cards[0]).toMatchObject({
      id: 'linzmaster',
      date: 'до 31 октября',
      category: 'ЛИНЗМАСТЕР',
      tagLabel: 'Акция',
      tagVariant: 'action',
      imageAlt: 'Диагностика',
      to: '/news/linzmaster',
    })
    expect(cards[1]).toMatchObject({
      date: '30 сентября',
      imageSrc: '',
      tagLabel: 'Новость',
      category: 'ТРЦ «Щёлковский»',
    })
  })

  it('неизвестный type помечает как other и не роняет карточку', () => {
    const [card] = mapHomeFeed([
      {
        type: 'podcast',
        slug: 'pod',
        title: 'Выпуск',
        image: '/a.jpg',
        date: '2026-01-02',
        period: null,
        source: null,
        url: '',
      },
    ])

    expect(card).toMatchObject({ tagVariant: 'other', tagLabel: 'podcast', date: '2 января' })
    expect(card).not.toHaveProperty('to')
  })

  it('внешний url не становится ссылкой карточки', () => {
    const [card] = mapHomeFeed([
      {
        type: 'news',
        slug: 'external',
        title: 'Снаружи',
        image: '/a.jpg',
        date: '2026-07-14',
        period: null,
        source: null,
        url: 'https://example.invalid/news',
      },
    ])

    expect(card).not.toHaveProperty('to')
  })

  it('пропускает элемент без slug', () => {
    expect(mapHomeFeed([{ type: 'news', slug: '  ', title: 'Без адреса' }])).toEqual([])
  })

  it('логотип издания из source.logo попадает в карточку', () => {
    const [card] = mapHomeFeed([
      {
        type: 'smi',
        slug: 'smi-1',
        title: 'Публикация',
        image: '/a.jpg',
        date: '2026-06-29',
        period: null,
        source: {
          kind: 'media',
          name: 'СМИ 24 НОВОСТИ',
          logo: ' https://stand.invalid/storage/media/logo.png ',
        },
        url: '/news/smi-1',
      },
    ])

    expect(card).toMatchObject({
      category: 'СМИ 24 НОВОСТИ',
      sourceLogoSrc: 'https://stand.invalid/storage/media/logo.png',
      tagVariant: 'smi',
    })
  })

  it('без логотипа или с чужим адресом в карточке остаётся название', () => {
    const sources = [
      { kind: 'media', name: 'MMG', logo: null },
      { kind: 'media', name: 'MMG', logo: '  ' },
      { kind: 'media', name: 'MMG', logo: 'javascript:alert(1)' },
    ]

    for (const source of sources) {
      const [card] = mapHomeFeed([
        { type: 'smi', slug: 'smi-2', title: 'Публикация', image: null, date: null, source },
      ])

      expect(card?.category).toBe('MMG')
      expect(card).not.toHaveProperty('sourceLogoSrc')
    }
  })
})

describe('mapHomeGallery', () => {
  it('форматирует дату и кладёт обложку в lightbox, если есть фото', () => {
    const [album] = mapHomeGallery([
      {
        slug: 'party',
        title: 'Вечеринка',
        date: '2026-05-30',
        cover: '  /storage/cover.jpg  ',
        photos_count: 13,
        has_video: false,
      },
    ])

    expect(album).toEqual({
      id: 'party',
      title: 'Вечеринка',
      date: '30.05.2026',
      imageSrc: '/storage/cover.jpg',
      imageAlt: 'Вечеринка',
      photoCount: 13,
      photos: ['/storage/cover.jpg'],
    })
    expect(album).not.toHaveProperty('has_video')
  })

  it('альбом без фото не открывает lightbox', () => {
    const [album] = mapHomeGallery([
      {
        slug: 'video',
        title: 'Ролик',
        date: '2026-03-08',
        cover: '/storage/cover.jpg',
        photos_count: 0,
        has_video: true,
      },
    ])

    expect(album?.photoCount).toBe(0)
    expect(album).not.toHaveProperty('photos')
    expect(album?.hasVideo).toBe(true)
  })

  it('пропускает альбом без обложки', () => {
    expect(mapHomeGallery([{ slug: 'empty', title: 'Пусто', cover: '  ' }])).toEqual([])
  })
})

describe('mapHomeBrands', () => {
  function brand(slug: string, name: string) {
    return {
      slug,
      name,
      logo: `https://stand.invalid/storage/${slug}-logo.png`,
      image: `https://stand.invalid/storage/${slug}-image.jpg`,
      url: `/shops/${slug}`,
    }
  }

  const brands = [
    brand('585-zolotoy', '585*Золотой'),
    brand('acoola', 'Acoola'),
    brand('adamas', 'ADAMAS'),
    brand('arya-home', 'ARYA home'),
    brand('befree', 'Befree'),
  ]

  it('делит плоский список API на две строки макета, остаток — в нижнюю', () => {
    const rows = mapHomeBrands(brands)

    expect(rows.map((row) => [row.id, row.direction, row.items.length])).toEqual([
      ['top', 'rtl', 2],
      ['bottom', 'ltr', 3],
    ])
  })

  it('берёт image для ленты, logo — фолбэк, ссылку — из url', () => {
    const [top] = mapHomeBrands([{ ...brands[0], image: '  ' }])

    expect(top?.items[0]).toEqual({
      id: '585-zolotoy',
      name: '585*Золотой',
      imageSrc: 'https://stand.invalid/storage/585-zolotoy-logo.png',
      imageAlt: '',
      shape: 'squircle',
      to: '/shops/585-zolotoy',
    })
  })

  it('чередует форму логотипа по позиции в ленте: прямоугольник, круг', () => {
    const rows = mapHomeBrands(brands)

    expect(rows.flatMap((row) => row.items.map((item) => item.shape))).toEqual([
      'squircle',
      'circle',
      'squircle',
      'circle',
      'squircle',
    ])
  })

  it('внешний url не становится ссылкой, а без картинки бренд пропускается', () => {
    const rows = mapHomeBrands([
      { ...brands[1], url: 'https://example.invalid/shop' },
      { ...brands[2], image: null, logo: null },
      { ...brands[3], slug: '  ' },
    ])

    expect(rows).toHaveLength(1)
    expect(rows[0]?.items).toEqual([
      {
        id: 'acoola',
        name: 'Acoola',
        imageSrc: 'https://stand.invalid/storage/acoola-image.jpg',
        imageAlt: '',
        shape: 'squircle',
      },
    ])
  })

  it('один бренд — одна строка, пустой список — пустой результат', () => {
    const rows = mapHomeBrands([brands[0]])

    expect(rows.map((row) => [row.direction, row.items.length])).toEqual([['rtl', 1]])
    expect(mapHomeBrands([])).toEqual([])
    expect(mapHomeBrands([{ name: 'EKONIKA', logo: '/storage/logo.png' }])).toEqual([])
  })
})

describe('mapHomeCategories', () => {
  const category = {
    slug: 'zhenskaya-odezhda',
    title: 'Женская одежда',
    image_left: 'https://stand.invalid/storage/categories/women-left.jpg',
    image_right: 'https://stand.invalid/storage/categories/women-right.jpg',
    url: '/shops?category=zhenskaya-odezhda',
  }

  it('маппит плитку в UI-тип: пара картинок, alt из title и ссылка на каталог', () => {
    expect(mapHomeCategories([category])).toEqual([
      {
        id: 'zhenskaya-odezhda',
        title: 'Женская одежда',
        leftImageSrc: 'https://stand.invalid/storage/categories/women-left.jpg',
        leftImageAlt: 'Женская одежда',
        rightImageSrc: 'https://stand.invalid/storage/categories/women-right.jpg',
        rightImageAlt: 'Женская одежда',
        to: '/shops?category=zhenskaya-odezhda',
      },
    ])
  })

  it('обрезает пробелы и отдаёт ссылку как путь сайта, а не сырой url', () => {
    const [tile] = mapHomeCategories([
      { ...category, title: '  Женская одежда  ', image_left: '  https://stand.invalid/a.jpg  ' },
    ])

    expect(tile).toMatchObject({
      title: 'Женская одежда',
      leftImageSrc: 'https://stand.invalid/a.jpg',
      to: '/shops?category=zhenskaya-odezhda',
    })
    expect(tile).not.toHaveProperty('url')
  })

  it('внешний адрес ссылкой не становится, плитка остаётся переключателем', () => {
    const [external, protocolRelative, empty] = mapHomeCategories([
      { ...category, slug: 'external', url: 'https://evil.example/shops' },
      { ...category, slug: 'protocol-relative', url: '//evil.example/shops' },
      { ...category, slug: 'empty', url: '   ' },
    ])

    expect(external?.to).toBeUndefined()
    expect(protocolRelative?.to).toBeUndefined()
    expect(empty?.to).toBeUndefined()
  })

  it('пропускает плитку без slug или без одной из картинок', () => {
    const tiles = mapHomeCategories([
      { ...category, slug: '   ' },
      { ...category, slug: 'no-right', image_right: null },
      { ...category, slug: 'no-left', image_left: '   ' },
      category,
    ])

    expect(tiles.map((tile) => tile.id)).toEqual(['zhenskaya-odezhda'])
  })

  it('без title плитка остаётся, alt декоративный', () => {
    const [tile] = mapHomeCategories([{ ...category, title: null }])

    expect(tile).toMatchObject({ title: '', leftImageAlt: '', rightImageAlt: '' })
  })

  it('пустой список — пустой результат', () => {
    expect(mapHomeCategories([])).toEqual([])
  })
})

describe('mapHomePromoCards', () => {
  const loyaltyCard = {
    id: 1,
    title: 'Программа лояльности',
    description: 'Привилегии',
    image: 'https://stand.invalid/storage/promo-cards/loyalty.png',
    url: '/loyalty',
    button: 'Подробнее',
  }

  it('маппит карточку: вариант и alt из title, ссылка из url', () => {
    expect(mapHomePromoCards([loyaltyCard])).toEqual([
      {
        id: 'promo-0',
        title: 'Программа лояльности',
        description: 'Привилегии',
        variant: 'loyalty',
        imageSrc: 'https://stand.invalid/storage/promo-cards/loyalty.png',
        imageAlt: 'Программа лояльности',
        buttonLabel: 'Подробнее',
        to: '/loyalty',
      },
    ])
  })

  it('пустой button подставляет текст сайта по варианту', () => {
    const cards = mapHomePromoCards([
      { ...loyaltyCard, button: null },
      { ...loyaltyCard, id: 2, title: 'Подарочные карты', url: '/gift-cards', button: '  ' },
    ])

    expect(cards.map((card) => [card.variant, card.buttonLabel])).toEqual([
      ['loyalty', 'Подробнее'],
      ['gift', 'Купить'],
    ])
  })

  it('пропускает карточку без картинки и без текста, внешняя ссылка остаётся без `to`', () => {
    const cards = mapHomePromoCards([
      { ...loyaltyCard, id: 3, image: null },
      { ...loyaltyCard, id: 4, image: 'javascript:alert(1)' },
      { ...loyaltyCard, id: 5, title: '  ', description: '' },
      { ...loyaltyCard, id: 6, url: 'https://example.invalid/loyalty' },
      loyaltyCard,
    ])

    expect(cards.map((card) => card.id)).toEqual(['promo-0', 'promo-1'])
    /** Внешняя ссылка админки ссылкой карточки не становится — раскладка остаётся подарочной. */
    expect(cards[0]).toMatchObject({ variant: 'gift', buttonLabel: 'Подробнее' })
    expect(cards[0]).not.toHaveProperty('to')
    expect(cards[1]).toMatchObject({ variant: 'loyalty', to: '/loyalty' })
  })

  it('раздел не пришёл в ответе — пустой список, демо подставит страница', () => {
    expect(mapHomePromoCards(undefined)).toEqual([])
    expect(mapHomePromoCards({})).toEqual([])
  })
})
