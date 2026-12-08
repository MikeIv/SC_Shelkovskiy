import { describe, expect, it } from 'vitest'
import { mountSuspended } from '@nuxt/test-utils/runtime'
import ResponsibilityHero from '~/components/responsibility/Hero.vue'

const props = {
  title: 'Социальная ответственность',
  imageSrc: '/images/cms/hero.webp',
  imageSrcMobile: '/images/cms/hero-mobile.webp',
  imageAlt: 'Социальная ответственность',
  breadcrumbs: [{ label: 'Главная', to: '/' }],
}

describe('ResponsibilityHero', () => {
  it('пока данные в пути — скелетон вместо кадра, без смены изображения', async () => {
    const wrapper = await mountSuspended(ResponsibilityHero, {
      props: { ...props, loading: true },
    })

    expect(wrapper.find('picture').exists()).toBe(false)
    expect(wrapper.find('img').exists()).toBe(false)
    expect(wrapper.find('[class*="skeleton"]').exists()).toBe(true)
  })

  it('после загрузки выводит кадр CMS и мобильный источник', async () => {
    const wrapper = await mountSuspended(ResponsibilityHero, {
      props: { ...props, loading: false },
    })

    expect(wrapper.find('[class*="skeleton"]').exists()).toBe(false)
    expect(wrapper.find('img').attributes('src')).toBe('/images/cms/hero-mobile.webp')
    expect(wrapper.find('source').attributes('srcset')).toBe('/images/cms/hero.webp')
  })
})
