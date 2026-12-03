import { describe, expect, it, vi } from 'vitest'
import { defineComponent, h } from 'vue'
import { mountSuspended, registerEndpoint } from '@nuxt/test-utils/runtime'
import MenuModal from '~/components/layout/MenuModal.vue'

const menuKeys = ['default', 'shops', 'cafes', 'services', 'entertainment', 'news', 'events']

/** Desktop-брейкпоинт: без него модалка рендерится на весь экран и кадр меню не нужен. */
function stubDesktopViewport() {
  vi.stubGlobal(
    'matchMedia',
    (query: string) =>
      ({
        matches: true,
        media: query,
        onchange: null,
        addEventListener: () => {},
        removeEventListener: () => {},
        addListener: () => {},
        removeListener: () => {},
        dispatchEvent: () => false,
      }) as never,
  )
}

const Host = defineComponent({
  async setup() {
    await useSiteLayout()

    return () => h(MenuModal, { open: true, anchor: null })
  },
})

describe('MenuModal — кадры меню', () => {
  it('берёт их из menu_images, а не из файлов фронта', async () => {
    stubDesktopViewport()

    registerEndpoint('/api/layout', () => ({
      data: {
        contacts: {
          address: '',
          metro: '',
          phone: '',
          phoneHref: '',
          email: '',
          emailHref: '',
          departments: [],
        },
        hours: { timezone: 'Europe/Moscow', week: [], exceptions: [], tenants: [] },
        socials: [],
        apps: [],
        ctaMax: null,
        menuImages: Object.fromEntries(
          menuKeys.map((key) => [key, `https://cdn.test/storage/settings/menu/${key}.jpg`]),
        ),
      },
    }))

    const wrapper = await mountSuspended(Host, { attachTo: document.body })
    const srcs = [...document.querySelectorAll('img')].map((img) => img.getAttribute('src') ?? '')

    expect(srcs).toHaveLength(menuKeys.length)

    for (const key of menuKeys) {
      expect(srcs.some((src) => src.includes(`settings/menu/${key}.jpg`))).toBe(true)
    }

    wrapper.unmount()
    document.body.innerHTML = ''
    vi.unstubAllGlobals()
  })
})
