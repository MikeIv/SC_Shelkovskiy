import { describe, expect, it } from 'vitest'
import { mountSuspended } from '@nuxt/test-utils/runtime'
import LoyaltySoon from '~/components/loyalty/Soon.vue'

const breadcrumbs = [{ label: 'Главная', to: '/' }, { label: 'Программа лояльности' }]

const props = {
  title: 'Программа лояльности ТРЦ «Щёлковский»',
  description: 'Совсем скоро вы сможете обменивать баллы на скидки и подарки',
  imageSrc: '/images/cms/loyalty-hero.jpg',
  imageSrcMobile: '/images/loyalty/soon-hero-mobile.jpg',
  ctaLabel: 'Подписаться на рассылку',
  ctaTo: '/',
  breadcrumbs,
}

describe('LoyaltySoon', () => {
  it('выводит заголовок, текст и кнопку первого блока из CMS', async () => {
    const wrapper = await mountSuspended(LoyaltySoon, { props })

    expect(wrapper.find('h1').text()).toBe('Программа лояльности ТРЦ «Щёлковский»')
    expect(wrapper.text()).toContain('обменивать баллы на скидки и подарки')

    const cta = wrapper.findAll('a').find((link) => link.text() === 'Подписаться на рассылку')
    expect(cta?.attributes('href')).toBe('/')
  })

  it('берёт картинку из CMS на планшете и кадр макета на мобильном', async () => {
    const wrapper = await mountSuspended(LoyaltySoon, { props })

    expect(wrapper.find('source').attributes('srcset')).toBe('/images/cms/loyalty-hero.jpg')
    expect(wrapper.find('picture img').attributes('src')).toBe(
      '/images/loyalty/soon-hero-mobile.jpg',
    )
  })

  it('без кнопки в CMS не выводит её и пустое описание', async () => {
    const wrapper = await mountSuspended(LoyaltySoon, {
      props: { ...props, description: '', ctaLabel: '', ctaTo: '' },
    })

    expect(wrapper.findAll('a').map((link) => link.text())).toEqual(['Главная'])
    expect(wrapper.find('p').exists()).toBe(false)
  })
})
