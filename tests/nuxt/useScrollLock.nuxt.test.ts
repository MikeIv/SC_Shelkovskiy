import { describe, expect, it } from 'vitest'
import { mountSuspended } from '@nuxt/test-utils/runtime'
import { ScrollLockProbe } from './support/ScrollLockProbe'

function rootStyle(): { overflow: string; gutter: string } {
  const root = document.documentElement

  return { overflow: root.style.overflow, gutter: root.style.scrollbarGutter }
}

describe('useScrollLock', () => {
  it('блокирует прокрутку на время жизни компонента и снимает её при размонтировании', async () => {
    expect(rootStyle().overflow).toBe('')

    const wrapper = await mountSuspended(ScrollLockProbe)

    expect(rootStyle().overflow).toBe('hidden')

    wrapper.unmount()

    expect(rootStyle().overflow).toBe('')
    expect(rootStyle().gutter).toBe('')
  })

  it('повторный lock не скапливается: разблокировка возвращает исходный стиль', async () => {
    const wrapper = await mountSuspended(ScrollLockProbe, { props: { lockCalls: 3 } })

    expect(rootStyle().overflow).toBe('hidden')

    wrapper.unmount()

    expect(rootStyle().overflow).toBe('')
    expect(rootStyle().gutter).toBe('')
  })

  it('держит блокировку, пока открыт хотя бы один оверлей', async () => {
    const first = await mountSuspended(ScrollLockProbe)
    const second = await mountSuspended(ScrollLockProbe)

    // Закрывается нижний оверлей: страница под открытым верхним остаётся заблокированной.
    first.unmount()

    expect(rootStyle().overflow).toBe('hidden')

    second.unmount()

    expect(rootStyle().overflow).toBe('')
    expect(rootStyle().gutter).toBe('')
  })

  it('не перетирает чужую инлайн-блокировку: unlock возвращает сохранённое значение', async () => {
    document.documentElement.style.overflow = 'clip'

    const wrapper = await mountSuspended(ScrollLockProbe)

    expect(rootStyle().overflow).toBe('hidden')

    wrapper.unmount()

    expect(rootStyle().overflow).toBe('clip')

    document.documentElement.style.overflow = ''
  })
})
