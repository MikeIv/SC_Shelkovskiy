import { describe, expect, it } from 'vitest'
import { feedItemPath, readFeedPage } from '#shared/utils/feedRoutes'

const newsItem = {
  type: 'news',
  slug: 'winter',
  url: '/news/winter',
}

describe('feedItemPath', () => {
  it('берёт путь сайта из админки', () => {
    expect(feedItemPath({ ...newsItem, url: ' /news/holiday ' })).toBe('/news/holiday')
  })

  it('без url строит детальную из slug и нормализует суффикс дубликата', () => {
    expect(feedItemPath({ ...newsItem, url: null })).toBe('/news/winter')
    expect(feedItemPath({ ...newsItem, url: '', slug: 'winter-dup-2' })).toBe('/news/winter')
  })

  it('внешний адрес ссылкой не становится: остаётся детальная из slug', () => {
    expect(feedItemPath({ ...newsItem, url: 'https://example.invalid/news' })).toBe('/news/winter')
    expect(feedItemPath({ slug: ' ', url: 'https://example.invalid/news' })).toBe('')
    expect(feedItemPath(null)).toBe('')
  })
})

describe('readFeedPage', () => {
  it('собирает пути карточек и номер последней страницы', () => {
    const page = readFeedPage({
      data: [
        newsItem,
        { slug: 'press', url: '/news/press', type: 'smi' },
        { slug: 'no-url', url: '' },
        { title: 'Без slug' },
      ],
      meta: { current_page: 2, last_page: 7, per_page: 50, total: 306 },
    })

    expect(page.paths).toEqual(['/news/winter', '/news/press', '/news/no-url'])
    expect(page.lastPage).toBe(7)
  })

  it('без meta и с мусором в ответе остаётся одна страница и пустой список', () => {
    expect(readFeedPage({ data: [] })).toEqual({ paths: [], lastPage: 1 })
    expect(readFeedPage({ meta: { last_page: 'много' } })).toEqual({ paths: [], lastPage: 1 })
    expect(readFeedPage(undefined)).toEqual({ paths: [], lastPage: 1 })
  })
})
