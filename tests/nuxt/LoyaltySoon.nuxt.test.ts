import { describe, expect, it, vi } from 'vitest'
import { mountSuspended } from '@nuxt/test-utils/runtime'
import LoyaltySoon from '~/components/loyalty/Soon.vue'
import { footerNewsletterId } from '~/utils/siteFooter'

const breadcrumbs = [{ label: 'Главная', to: '/' }, { label: 'Программа лояльности' }]

const props = {
  title: 'Программа лояльности ТРЦ «Щёлковский»',
  description: 'Совсем скоро вы сможете обменивать баллы на скидки и подарки',
  imageSrc: '/images/cms/loyalty-hero.jpg',
  imageSrcMobile: '/images/loyalty/soon-hero-mobile.jpg',
  ctaLabel: 'Подписаться на рассылку',
  breadcrumbs,
}

describe('LoyaltySoon', () => {
  it('выводит заголовок, текст и кнопку первого блока из CMS', async () => {
    const wrapper = await mountSuspended(LoyaltySoon, { props })

    expect(wrapper.find('h1').text()).toBe('Программа лояльности ТРЦ «Щёлковский»')
    expect(wrapper.text()).toContain('обменивать баллы на скидки и подарки')
    expect(wrapper.get('button').text()).toBe('Подписаться на рассылку')
  })

  it('берёт картинку из CMS на планшете и кадр макета на мобильном', async () => {
    const wrapper = await mountSuspended(LoyaltySoon, { props })

    expect(wrapper.find('source').attributes('srcset')).toBe('/images/cms/loyalty-hero.jpg')
    expect(wrapper.find('picture img').attributes('src')).toBe(
      '/images/loyalty/soon-hero-mobile.jpg',
    )
  })

  it('по клику прокручивает к форме подписки в футере и фокусит поле почты', async () => {
    const newsletter = document.createElement('section')
    newsletter.id = footerNewsletterId

    const email = document.createElement('input')
    email.type = 'email'
    newsletter.append(email)
    document.body.append(newsletter)

    // jsdom не реализует scrollIntoView — метод подставляется на узел-мишень.
    const scrollIntoView = vi.fn()
    newsletter.scrollIntoView = scrollIntoView

    const wrapper = await mountSuspended(LoyaltySoon, { props, attachTo: document.body })
    await wrapper.get('button').trigger('click')

    expect(scrollIntoView).toHaveBeenCalledTimes(1)
    expect(document.activeElement).toBe(email)

    wrapper.unmount()
    newsletter.remove()
  })

  it('без кнопки в CMS не выводит её и пустое описание', async () => {
    const wrapper = await mountSuspended(LoyaltySoon, {
      props: { ...props, description: '', ctaLabel: '' },
    })

    expect(wrapper.findAll('a').map((link) => link.text())).toEqual(['Главная'])
    expect(wrapper.find('button').exists()).toBe(false)
    expect(wrapper.find('p').exists()).toBe(false)
  })
})
