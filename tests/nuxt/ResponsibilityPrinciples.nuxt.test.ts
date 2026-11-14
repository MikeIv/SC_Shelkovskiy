import { describe, expect, it } from 'vitest'
import { mountSuspended } from '@nuxt/test-utils/runtime'
import type { PageFeatureItem } from '#shared/types/page'
import ResponsibilityPrinciples from '~/components/responsibility/Principles.vue'

const items: PageFeatureItem[] = [
  { title: 'Доступная среда', text: 'Пандусы и лифты', image: '', icon: 'access' },
  { title: 'Осознанное потребление', text: 'Ответственные покупки', image: '', icon: 'recycle' },
  { title: 'Забота об экологии', text: 'Бережное отношение', image: '', icon: 'leaf' },
  { title: 'Благотворительность', text: 'Помощь людям', image: '', icon: 'charity' },
]

describe('ResponsibilityPrinciples', () => {
  it('выводит заголовок, описание и карточки из блока features', async () => {
    const wrapper = await mountSuspended(ResponsibilityPrinciples, {
      props: {
        title: 'Комфорт для всех',
        description: 'Доступная среда для всех',
        items,
      },
    })

    expect(wrapper.find('h2').text()).toBe('Комфорт для всех')
    expect(wrapper.text()).toContain('Доступная среда для всех')
    expect(wrapper.findAll('article h3').map((heading) => heading.text())).toEqual([
      'Доступная среда',
      'Осознанное потребление',
      'Забота об экологии',
      'Благотворительность',
    ])
  })

  it('берёт иконку из CMS, а без загрузки — текущую по порядку', async () => {
    const wrapper = await mountSuspended(ResponsibilityPrinciples, {
      props: {
        title: 'Комфорт',
        description: '',
        items: items.map((item, index) =>
          index === 1 ? { ...item, image: '/images/cms/recycle.svg' } : item,
        ),
      },
    })

    const icons = wrapper.findAll('article img')
    expect(icons).toHaveLength(4)
    expect(icons[0]?.attributes('src')).toBe('/images/responsibility/icon-access.svg')
    expect(icons[1]?.attributes('src')).toBe('/images/cms/recycle.svg')
    expect(icons[2]?.attributes('src')).toBe('/images/responsibility/icon-leaf.svg')
    expect(icons[3]?.attributes('src')).toBe('/images/responsibility/icon-charity.svg')
  })
})
