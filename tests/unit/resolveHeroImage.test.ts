import { describe, expect, it } from 'vitest'
import { resolveHeroImage } from '#shared/utils/resolveHeroImage'

describe('resolveHeroImage', () => {
  it('на телефоне берёт image_mobile, а на десктопе — image', () => {
    expect(resolveHeroImage('/cms/hero.jpg', '/cms/hero-mobile.jpg', '/images/hero.jpg')).toEqual({
      imageSrc: '/cms/hero.jpg',
      imageSrcMobile: '/cms/hero-mobile.jpg',
    })
  })

  it('без image_mobile оставляет на телефоне десктопную картинку', () => {
    expect(resolveHeroImage('/cms/hero.jpg', '', '/images/hero.jpg')).toEqual({
      imageSrc: '/cms/hero.jpg',
      imageSrcMobile: '/cms/hero.jpg',
    })
  })

  it('без картинки в CMS отдаёт кадр макета для обоих размеров', () => {
    expect(resolveHeroImage('', null, '/images/hero.jpg')).toEqual({
      imageSrc: '/images/hero.jpg',
      imageSrcMobile: '/images/hero.jpg',
    })
  })
})
