import { describe, expect, it } from 'vitest'
import { createError, getQuery } from 'h3'
import { mountSuspended, registerEndpoint } from '@nuxt/test-utils/runtime'
import { shopsCatalogItems } from '~/data/shopsCatalogItems'
import { CatalogProbe } from './support/CatalogProbe'

const apiShop = {
  id: '1',
  imageSrc: '/images/home/brands/zolotoy.png',
  imageAlt: 'Из API',
  category: 'Одежда',
  categorySlug: 'odezhda',
  title: 'Из API',
  floor: '1 этаж',
  to: '/shops/iz-api',
  mapUrl: '/map?tenant=iz-api',
  tenantId: 'iz-api',
}

describe('useCatalog', () => {
  it('кладёт список и счётчики фильтров из API в стор', async () => {
    registerEndpoint('/api/tenants', () => ({
      data: {
        items: [apiShop],
        filters: {
          categories: [{ value: 'odezhda', label: 'Одежда', count: 6 }],
          floors: [{ value: '1 этаж', label: '1 этаж', count: 41 }],
        },
        total: 1,
      },
    }))

    const wrapper = await mountSuspended(CatalogProbe, { props: { catalog: 'shops' } })

    expect(wrapper.attributes('data-total')).toBe('1')
    expect(wrapper.attributes('data-first')).toBe('Из API')
    expect(wrapper.attributes('data-odezhda')).toBe('6')
    expect(wrapper.attributes('data-fallback')).toBe('false')
    expect(wrapper.attributes('data-breakfast')).toBe('false')
  })

  it('при ошибке upstream оставляет мок раздела', async () => {
    registerEndpoint('/api/tenants', () => {
      throw createError({ statusCode: 503, statusMessage: 'API upstream is not configured' })
    })

    const wrapper = await mountSuspended(CatalogProbe, { props: { catalog: 'shops' } })

    expect(wrapper.attributes('data-fallback')).toBe('true')
    expect(wrapper.attributes('data-first')).toBe(shopsCatalogItems[0]?.title)
    expect(wrapper.attributes('data-count')).toBe(String(shopsCatalogItems.length))
  })

  it('прячет завтраки, пока в данных кафе их нет', async () => {
    registerEndpoint('/api/tenants', () => ({
      data: {
        items: [{ ...apiShop, id: '2', title: 'Кофе', breakfast: false, tags: [] }],
        filters: { categories: [], floors: [] },
        total: 1,
      },
    }))

    const wrapper = await mountSuspended(CatalogProbe, { props: { catalog: 'cafes' } })

    expect(wrapper.attributes('data-breakfast')).toBe('false')
    expect(wrapper.attributes('data-lunch')).toBe('false')
    expect(wrapper.attributes('data-first')).toBe('Кофе')
  })

  it('фильтрует категорию в API, а не на клиенте', async () => {
    const requested: string[] = []

    registerEndpoint('/api/tenants', (event) => {
      requested.push(String(getQuery(event).category ?? ''))

      return {
        data: {
          /**
           * Основная категория бренда не совпадает с выбранной: в админке у арендатора
           * есть ещё набор «все категории», и API уже отфильтровал по нему список.
           */
          items: [
            {
              ...apiShop,
              id: '3',
              category: 'Обувь, сумки и аксессуары',
              categorySlug: 'obuv-sumki-i-aksessuary',
            },
          ],
          filters: {
            categories: [{ value: 'muzhskaya-odezhda', label: 'Мужская одежда', count: 18 }],
            floors: [],
          },
          total: 1,
        },
      }
    })

    const wrapper = await mountSuspended(CatalogProbe, {
      props: { catalog: 'shops', category: 'muzhskaya-odezhda' },
    })

    expect(requested).toContain('muzhskaya-odezhda')
    expect(wrapper.attributes('data-count')).toBe('1')
    expect(wrapper.attributes('data-first')).toBe('Из API')
  })

  it('название категории (кафе без meta.filters) остаётся клиентским фильтром', async () => {
    const requested: string[] = []

    registerEndpoint('/api/tenants', (event) => {
      requested.push(String(getQuery(event).category ?? ''))

      return {
        data: {
          items: [
            { ...apiShop, id: '1', title: 'Кофе', category: 'Еда', categorySlug: undefined },
            { ...apiShop, id: '2', title: 'Бар', category: 'Напитки', categorySlug: undefined },
          ],
          filters: { categories: [], floors: [] },
          total: 2,
        },
      }
    })

    const wrapper = await mountSuspended(CatalogProbe, {
      props: { catalog: 'cafes', categoryAfterLoad: 'Еда' },
    })

    /** API не умеет фильтровать по названию: запрос с ним получил бы 400. */
    expect(requested).not.toContain('Еда')
    expect(wrapper.attributes('data-count')).toBe('1')
    expect(wrapper.attributes('data-first')).toBe('Кофе')
  })

  it('находит латинский бренд кириллическим запросом без поля синонимов', async () => {
    registerEndpoint('/api/tenants', () => ({
      data: {
        items: [
          { ...apiShop, id: '1', title: 'ASKONA' },
          { ...apiShop, id: '2', title: 'ADAMAS' },
        ],
        filters: { categories: [], floors: [] },
        total: 2,
      },
    }))

    const wrapper = await mountSuspended(CatalogProbe, {
      props: { catalog: 'shops', query: 'аскона' },
    })

    expect(wrapper.attributes('data-count')).toBe('1')
    expect(wrapper.attributes('data-first')).toBe('ASKONA')
  })

  it('находит бренд по поисковым словам из админки', async () => {
    registerEndpoint('/api/tenants', () => ({
      data: {
        items: [
          { ...apiShop, id: '1', title: 'ACOOLA' },
          { ...apiShop, id: '2', title: 'ASKONA', searchTerms: ['аскона', 'матрасы'] },
        ],
        filters: { categories: [], floors: [] },
        total: 2,
      },
    }))

    const wrapper = await mountSuspended(CatalogProbe, {
      props: { catalog: 'shops', query: 'матрасы' },
    })

    expect(wrapper.attributes('data-count')).toBe('1')
    expect(wrapper.attributes('data-first')).toBe('ASKONA')
  })
})
