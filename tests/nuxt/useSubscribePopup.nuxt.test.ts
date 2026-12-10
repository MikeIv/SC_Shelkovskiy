import { beforeEach, describe, expect, it, vi } from 'vitest'
import { defineComponent, h } from 'vue'
import type { VueWrapper } from '@vue/test-utils'
import { mountSuspended } from '@nuxt/test-utils/runtime'
import { useSubscribePopupAutoOpen } from '~/composables/useSubscribePopup'
import { useLayoutStore } from '~/stores/layout'

/** Задержка в тесте короткая: проверяем поведение, а не конкретные 5 секунд. */
const DELAY = 10

const CLOSED_STORAGE_KEY = 'subscribe-popup-closed'

/** Пробник попапа: состояние в атрибутах — телепорт в `body` читать не нужно. */
const SubscribePopupProbe = defineComponent({
  setup() {
    const { open, content, close } = useSubscribePopupAutoOpen(DELAY)

    return () =>
      h(
        'div',
        {
          'data-open': String(open.value),
          'data-title': content.value.title,
          'data-href': content.value.ctaHref,
        },
        [h('button', { type: 'button', onClick: close }, 'Закрыть')],
      )
  },
})

function isOpen(wrapper: VueWrapper): boolean {
  return wrapper.attributes('data-open') === 'true'
}

beforeEach(() => {
  sessionStorage.clear()
})

describe('useSubscribePopupAutoOpen', () => {
  it('открывается сам по таймеру', async () => {
    const wrapper = await mountSuspended(SubscribePopupProbe)

    await vi.waitFor(() => expect(isOpen(wrapper)).toBe(true))

    wrapper.unmount()
  })

  it('после закрытия не открывается повторно в этой же сессии', async () => {
    const first = await mountSuspended(SubscribePopupProbe)

    await vi.waitFor(() => expect(isOpen(first)).toBe(true))
    await first.find('button').trigger('click')

    expect(isOpen(first)).toBe(false)
    expect(sessionStorage.getItem(CLOSED_STORAGE_KEY)).toBe('1')

    first.unmount()

    const second = await mountSuspended(SubscribePopupProbe)

    await new Promise((resolve) => setTimeout(resolve, DELAY * 5))

    expect(isOpen(second)).toBe(false)

    second.unmount()
  })

  it('берёт заголовок и ссылку из cta_max, а без него отдаёт мок', async () => {
    const store = useLayoutStore()
    const mockCtaMax = store.ctaMax

    expect(mockCtaMax?.title).toBe('Узнай первым')

    store.ctaMax = {
      url: 'https://max.ru/channel',
      title: 'Заголовок из админки',
      description: 'Описание из админки',
      imageSrc: '',
      imageAlt: '',
    }

    const wrapper = await mountSuspended(SubscribePopupProbe)

    expect(wrapper.attributes('data-title')).toBe('Заголовок из админки')
    expect(wrapper.attributes('data-href')).toBe('https://max.ru/channel')

    wrapper.unmount()
    store.ctaMax = mockCtaMax
  })

  it('ссылку на канал MAX берёт из соцсетей подвала, если cta_max.url пуст', async () => {
    const store = useLayoutStore()
    const mockCtaMax = store.ctaMax
    const mockSocials = store.socials

    store.ctaMax = { url: '', title: '', description: '', imageSrc: '', imageAlt: '' }
    store.socials = [
      {
        label: 'Max',
        href: 'https://max.ru/trc_schelkovsky',
        icon: 'local:social-max',
        iconSrc: null,
      },
    ]

    const wrapper = await mountSuspended(SubscribePopupProbe)

    expect(wrapper.attributes('data-title')).toBe('Узнай первым')
    expect(wrapper.attributes('data-href')).toBe('https://max.ru/trc_schelkovsky')

    wrapper.unmount()
    store.ctaMax = mockCtaMax
    store.socials = mockSocials
  })

  it('явный cta_max.url важнее ссылки из подвала', async () => {
    const store = useLayoutStore()
    const mockCtaMax = store.ctaMax
    const mockSocials = store.socials

    store.ctaMax = {
      url: 'https://max.ru/admin',
      title: '',
      description: '',
      imageSrc: '',
      imageAlt: '',
    }
    store.socials = [
      {
        label: 'Max',
        href: 'https://max.ru/trc_schelkovsky',
        icon: 'local:social-max',
        iconSrc: null,
      },
    ]

    const wrapper = await mountSuspended(SubscribePopupProbe)

    expect(wrapper.attributes('data-href')).toBe('https://max.ru/admin')

    wrapper.unmount()
    store.ctaMax = mockCtaMax
    store.socials = mockSocials
  })
})
