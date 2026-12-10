import { describe, expect, it, vi } from 'vitest'
import { defineComponent, h, nextTick, ref } from 'vue'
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

function registerLayoutEndpoint() {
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
    registerLayoutEndpoint()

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

describe('MenuModal — позиция desktop-панели', () => {
  it('не pinned — верх у нижней кромки бара, pinned — отступ 16px', async () => {
    stubDesktopViewport()
    registerLayoutEndpoint()

    const header = document.createElement('header')
    const anchor = document.createElement('button')
    header.appendChild(anchor)
    document.body.appendChild(header)
    anchor.getBoundingClientRect = () => ({ bottom: 100 }) as DOMRect

    const open = ref(false)
    const PositionHost = defineComponent({
      async setup() {
        await useSiteLayout()

        return () => h(MenuModal, { open: open.value, anchor })
      },
    })

    const wrapper = await mountSuspended(PositionHost, { attachTo: document.body })
    open.value = true
    await nextTick()
    await nextTick()

    // Transition в окружении застаблен — клип-контейнер ищем по классу, не по parentElement.
    const clip = document.querySelector('[class*="panelClip"]') as HTMLElement
    expect(clip.style.top).toBe('100px')
    expect(clip.getAttribute('data-shadow')).toBeNull()

    header.setAttribute('data-surface', 'white')
    window.dispatchEvent(new Event('resize'))
    await nextTick()
    expect(clip.getAttribute('data-shadow')).toBe('multiply')
    expect(document.querySelector('[class*="shadow"]')).not.toBeNull()

    header.setAttribute('data-pinned', '')
    window.dispatchEvent(new Event('resize'))
    await nextTick()
    expect(clip.style.top).toBe('116px')

    wrapper.unmount()
    document.body.innerHTML = ''
    vi.unstubAllGlobals()
  })
})
