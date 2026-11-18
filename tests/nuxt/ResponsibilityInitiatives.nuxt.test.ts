import { describe, expect, it } from 'vitest'
import { mountSuspended } from '@nuxt/test-utils/runtime'
import type { PageTabPointItem } from '#shared/types/page'
import ResponsibilityInitiatives from '~/components/responsibility/Initiatives.vue'

const items: PageTabPointItem[] = [
  { title: 'Среда для маломобильных', html: '<p>Пандусы и лифты</p>', image: '', points: [] },
  {
    title: 'Контейнер для вещей',
    html: '<p>Сбор ненужных вещей</p>',
    image: '',
    points: ['Принимаем одежду', 'Принимаем книги'],
  },
]

describe('ResponsibilityInitiatives', () => {
  it('переключает вкладки и выводит HTML из CMS', async () => {
    const wrapper = await mountSuspended(ResponsibilityInitiatives, {
      props: { title: 'Социальные инициативы', items },
    })

    expect(wrapper.find('h2').text()).toBe('Социальные инициативы')

    const tabs = wrapper.findAll('button')
    expect(tabs).toHaveLength(2)
    expect(tabs[0]?.attributes('aria-selected')).toBe('true')
    expect(tabs[1]?.attributes('aria-selected')).toBe('false')
    expect(wrapper.text()).toContain('Пандусы и лифты')
    expect(wrapper.find('ul').exists()).toBe(false)

    await tabs[1]?.trigger('click')

    expect(tabs[1]?.attributes('aria-selected')).toBe('true')
    expect(wrapper.text()).toContain('Сбор ненужных вещей')
    expect(wrapper.text()).not.toContain('Пандусы и лифты')
  })

  it('выводит пункты вкладки из CMS списком', async () => {
    const wrapper = await mountSuspended(ResponsibilityInitiatives, {
      props: { title: 'Социальные инициативы', items },
    })

    await wrapper.findAll('button')[1]?.trigger('click')

    const points = wrapper.findAll('li')
    expect(points.map((point) => point.text())).toEqual(['Принимаем одежду', 'Принимаем книги'])
  })

  it('без картинки в CMS оставляет фото дизайна, с картинкой — подпись из заголовка', async () => {
    const wrapper = await mountSuspended(ResponsibilityInitiatives, {
      props: {
        title: 'Социальные инициативы',
        items: [
          {
            title: 'Среда для маломобильных',
            html: '<p>Пандусы и лифты</p>',
            image: '',
            points: [],
          },
          {
            title: 'Контейнер для вещей',
            html: '<p>Сбор ненужных вещей</p>',
            image: '/images/cms/container.webp',
            points: [],
          },
        ],
      },
    })

    expect(wrapper.find('img').attributes('src')).toBe(
      '/images/responsibility/initiative-entrance.jpg',
    )
    expect(wrapper.find('img').attributes('alt')).toBe(
      'Стеклянный вход в торговый центр: двери, пандус и тактильная плитка',
    )

    await wrapper.findAll('button')[1]?.trigger('click')

    expect(wrapper.find('img').attributes('src')).toBe('/images/cms/container.webp')
    expect(wrapper.find('img').attributes('alt')).toBe('Контейнер для вещей')
  })
})
