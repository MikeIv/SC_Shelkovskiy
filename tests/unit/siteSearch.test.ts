import { describe, expect, it } from 'vitest'
import type { SearchHit } from '#shared/types/search'
import { buildSiteSearchIndex, searchSite } from '#shared/utils/siteSearch'

function hit(
  overrides: Partial<SearchHit> & Pick<SearchHit, 'id' | 'sectionId' | 'title'>,
): SearchHit {
  return { meta: '', to: '/', ...overrides }
}

const askona = hit({
  id: 'shops-1',
  sectionId: 'shops',
  title: 'ASKONA',
  meta: '2 этаж',
  to: '/shops/askona',
  searchTerms: ['аскона', 'матрасы'],
})
const coffee = hit({ id: 'cafes-1', sectionId: 'cafes', title: 'Coffee Bean', meta: '1 этаж' })
const news = hit({ id: 'news-1', sectionId: 'news', title: 'Зимняя коллекция', meta: 'Новость' })

const index = buildSiteSearchIndex([askona, coffee, news])

describe('searchSite', () => {
  it('находит бренд по синониму из админки и группирует по разделам', () => {
    expect(searchSite(index, 'аскона')).toEqual([
      { id: 'shops', label: 'Магазины', items: [askona] },
    ])
  })

  it('держит порядок разделов как в ТЗ, а не порядок входа', () => {
    const groups = searchSite(index, 'этаж')

    expect(groups.map((group) => group.id)).toEqual(['shops', 'cafes'])
  })

  it('ранжирует внутри раздела по точности совпадения', () => {
    const exact = hit({ id: 'shops-2', sectionId: 'shops', title: 'Аскон' })
    const prefix = hit({ id: 'shops-3', sectionId: 'shops', title: 'ASKONA' })
    const ranked = searchSite(buildSiteSearchIndex([prefix, exact]), 'аскон')

    expect(ranked[0]?.items.map((item) => item.title)).toEqual(['Аскон', 'ASKONA'])
  })

  it('ищет по серому тексту: раздел и дата', () => {
    expect(searchSite(index, 'новость')[0]?.items[0]?.title).toBe('Зимняя коллекция')
  })

  it('пустой запрос даёт пустую выдачу без empty-state', () => {
    expect(searchSite(index, '   ')).toEqual([])
  })
})
