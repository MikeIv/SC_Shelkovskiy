import { describe, expect, it } from 'vitest'
import { mountSuspended } from '@nuxt/test-utils/runtime'
import LayoutHeader from '~/components/layout/Header.vue'

function setScrollY(value: number): void {
  Object.defineProperty(window, 'scrollY', { value, configurable: true })
}

/** Скролл-обработчик шапки считает состояние в следующем кадре. */
function nextFrame(): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, 60))
}

function wait(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

describe('LayoutHeader — возврат наверх', () => {
  it('держит шапку вне потока, пока раскрывается nav', async () => {
    setScrollY(0)
    const wrapper = await mountSuspended(LayoutHeader, { attachTo: document.body })
    const header = wrapper.get('header')

    setScrollY(600)
    window.dispatchEvent(new Event('scroll'))
    await nextFrame()
    expect(header.attributes('data-pinned')).toBeDefined()

    setScrollY(0)
    window.dispatchEvent(new Event('scroll'))
    await nextFrame()

    // Полоса уже не свёрнута, но шапка ещё вне потока: spacer держит место, пока nav
    // раскрывается, и контент не прыгает.
    expect(header.attributes('data-pinned')).toBeUndefined()
    expect(header.attributes('data-out-of-flow')).toBeDefined()

    await wait(360)
    await nextFrame()
    expect(header.attributes('data-out-of-flow')).toBeUndefined()

    wrapper.unmount()
    document.body.innerHTML = ''
    setScrollY(0)
  })
})
