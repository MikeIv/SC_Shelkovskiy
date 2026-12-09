import { describe, expect, it } from 'vitest'
import { nextTick } from 'vue'
import type { VueWrapper } from '@vue/test-utils'
import { mountSuspended } from '@nuxt/test-utils/runtime'
import type { AwardsDetailItem } from '#shared/types/awards'
import { API_IMAGE_HOST } from '#shared/utils/apiImageHost'
import AwardsDetailArticle from '~/components/awards/DetailArticle.vue'

const base: AwardsDetailItem = {
  id: 'pozhertvovanie',
  date: '12 сентября',
  dateIso: '2024-09-12',
  title: 'Пожертвование приюту',
  subtitle: '',
  paragraphs: [],
  bodyHtml: '<p>Текст из CMS</p>',
  imageSrc: `https://${API_IMAGE_HOST}/storage/awards/letter.jpeg`,
  imageAlt: 'Письмо приюта',
  seo: null,
}

const OPEN_LABEL = 'Открыть изображение целиком'
const OPEN_BUTTON = `button[aria-label^="${OPEN_LABEL}"]`

function dialogOf(): HTMLElement | null {
  return document.body.querySelector('[role="dialog"]')
}

async function openLightbox(wrapper: VueWrapper): Promise<void> {
  await wrapper.get(OPEN_BUTTON).trigger('click')
  await nextTick()
}

describe('AwardsDetailArticle — просмотр картинки', () => {
  it('клик по картинке открывает её в лайтбоксе тем же источником', async () => {
    const wrapper = await mountSuspended(AwardsDetailArticle, { props: { item: base } })

    expect(dialogOf()).toBeNull()

    await openLightbox(wrapper)

    const image = dialogOf()?.querySelector('img')

    expect(image?.getAttribute('src')).toBe(wrapper.get('img').attributes('src'))
    expect(image?.getAttribute('src')).toContain('/_ipx/')
    expect(image?.getAttribute('alt')).toBe('Письмо приюта')

    wrapper.unmount()
  })

  it('кадр в колонке остаётся картинкой с alt, а не ссылкой', async () => {
    const wrapper = await mountSuspended(AwardsDetailArticle, { props: { item: base } })

    const trigger = wrapper.get(OPEN_BUTTON)

    expect(trigger.attributes('type')).toBe('button')
    expect(trigger.attributes('aria-label')).toBe(`${OPEN_LABEL}: Письмо приюта`)
    expect(trigger.get('img').attributes('alt')).toBe('Письмо приюта')
  })

  it('в лайтбоксе одного кадра нет стрелок и счётчика', async () => {
    const wrapper = await mountSuspended(AwardsDetailArticle, { props: { item: base } })

    await openLightbox(wrapper)

    const dialog = dialogOf()

    expect(dialog?.querySelectorAll('button')).toHaveLength(1)
    expect(dialog?.textContent).not.toContain('1/1')

    wrapper.unmount()
  })

  it('кадр лежит на затемнении и закрывается кликом мимо фото', async () => {
    const wrapper = await mountSuspended(AwardsDetailArticle, { props: { item: base } })

    await openLightbox(wrapper)

    const dialog = dialogOf()

    expect(dialog?.getAttribute('data-variant')).toBe('overlay')

    dialog?.querySelector('img')?.click()
    await nextTick()
    expect(dialogOf()).not.toBeNull()

    dialog?.click()
    await nextTick()
    expect(dialogOf()).toBeNull()

    wrapper.unmount()
  })

  it('закрытие по кнопке убирает лайтбокс', async () => {
    const wrapper = await mountSuspended(AwardsDetailArticle, { props: { item: base } })

    await openLightbox(wrapper)

    expect(document.documentElement.style.overflow).toBe('hidden')

    const close = dialogOf()?.querySelector<HTMLButtonElement>('button[aria-label="Закрыть"]')

    expect(close).toBeTruthy()
    close?.click()
    await nextTick()

    expect(dialogOf()).toBeNull()

    // В happy-dom after-leave не доигрывается, разблокировку ждём от снятия компонента.
    wrapper.unmount()
    expect(document.documentElement.style.overflow).toBe('')
  })

  it('без картинки триггера нет и лайтбокс не открывается', async () => {
    const wrapper = await mountSuspended(AwardsDetailArticle, {
      props: { item: { ...base, imageSrc: '' } },
    })

    expect(wrapper.find(OPEN_BUTTON).exists()).toBe(false)
    expect(dialogOf()).toBeNull()
  })

  it('фокус уходит на крестик и после закрытия возвращается на картинку', async () => {
    const wrapper = await mountSuspended(AwardsDetailArticle, {
      props: { item: base },
      attachTo: document.body,
    })

    const trigger = wrapper.get(OPEN_BUTTON).element as HTMLElement

    // Клик мышью не фокусит кнопку в happy-dom: ставим фокус так, как его оставил бы Tab.
    trigger.focus()

    await openLightbox(wrapper)
    await nextTick()

    const close = dialogOf()?.querySelector<HTMLButtonElement>('button[aria-label="Закрыть"]')

    expect(document.activeElement).toBe(close)

    close?.click()
    await nextTick()

    expect(document.activeElement).toBe(trigger)

    wrapper.unmount()
  })
})
