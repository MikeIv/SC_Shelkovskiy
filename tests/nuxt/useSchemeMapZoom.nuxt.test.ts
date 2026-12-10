import { describe, expect, it } from 'vitest'
import { defineComponent, h, nextTick, ref } from 'vue'
import { mountSuspended } from '@nuxt/test-utils/runtime'
import type { SchemeFloorPlan } from '#shared/types/scheme'
import { useSchemeMapZoom } from '~/composables/useSchemeMapZoom'

const floor: SchemeFloorPlan = {
  id: '2',
  label: '2',
  width: 100,
  height: 50,
  backgroundSrc: '/images/scheme/floor-2.svg',
  backgroundAlt: 'Схема 2 этажа ТРЦ «Щёлковский»',
  units: [],
}

type TouchPoint = readonly [number, number]

/** Касания в координатах окна: композабл читает только `touches` события. */
function touchEvent(type: string, points: readonly TouchPoint[]): Event {
  const touches = points.map(([clientX, clientY]) => ({ clientX, clientY }))
  const event = new Event(type, { bubbles: true, cancelable: true })

  Object.defineProperty(event, 'touches', {
    value: { length: touches.length, item: (index: number) => touches[index] ?? null },
  })

  return event
}

const Harness = defineComponent({
  setup() {
    const currentFloor = ref<SchemeFloorPlan>(floor)

    return { ...useSchemeMapZoom(currentFloor), currentFloor }
  },
  render() {
    return h('div', { ref: 'scrollerRef', class: 'scroller' }, [
      h('div', { 'data-scheme-surface': '' }),
    ])
  },
})

type ZoomHarness = {
  zoom: number
  canZoomOut: boolean
  zoomIn: () => void
  zoomOut: () => void
}

async function mountScroller(): Promise<{
  scroller: Element
  zoom: () => number
  zoomIn: () => void
  zoomOut: () => void
  canZoomOut: () => boolean
}> {
  const wrapper = await mountSuspended(Harness)
  await nextTick()
  const vm = wrapper.vm as unknown as ZoomHarness

  return {
    scroller: wrapper.find('.scroller').element,
    zoom: () => vm.zoom,
    zoomIn: () => vm.zoomIn(),
    zoomOut: () => vm.zoomOut(),
    canZoomOut: () => vm.canZoomOut,
  }
}

describe('useSchemeMapZoom: жест двумя пальцами', () => {
  it('разведение пальцев приближает схему и отменяет жест браузера', async () => {
    const { scroller, zoom } = await mountScroller()

    scroller.dispatchEvent(
      touchEvent('touchstart', [
        [100, 100],
        [200, 100],
      ]),
    )

    const move = touchEvent('touchmove', [
      [50, 100],
      [250, 100],
    ])
    const defaultNotPrevented = scroller.dispatchEvent(move)
    await nextTick()

    expect(defaultNotPrevented).toBe(false)
    expect(zoom()).toBe(2)
  })

  it('сведение пальцев уменьшает схему', async () => {
    const { scroller, zoom } = await mountScroller()

    scroller.dispatchEvent(
      touchEvent('touchstart', [
        [100, 100],
        [200, 100],
      ]),
    )
    scroller.dispatchEvent(
      touchEvent('touchmove', [
        [50, 100],
        [250, 100],
      ]),
    )
    await nextTick()

    scroller.dispatchEvent(touchEvent('touchend', []))
    scroller.dispatchEvent(
      touchEvent('touchstart', [
        [50, 100],
        [250, 100],
      ]),
    )
    scroller.dispatchEvent(
      touchEvent('touchmove', [
        [100, 100],
        [200, 100],
      ]),
    )
    await nextTick()

    expect(zoom()).toBe(1)
  })

  it('не выходит за пределы масштаба', async () => {
    const { scroller, zoom } = await mountScroller()

    scroller.dispatchEvent(
      touchEvent('touchstart', [
        [0, 100],
        [100, 100],
      ]),
    )
    scroller.dispatchEvent(
      touchEvent('touchmove', [
        [0, 100],
        [1000, 100],
      ]),
    )
    await nextTick()

    expect(zoom()).toBe(4)
  })

  it('одно касание не меняет масштаб', async () => {
    const { scroller, zoom } = await mountScroller()

    scroller.dispatchEvent(
      touchEvent('touchstart', [
        [100, 100],
        [200, 100],
      ]),
    )
    scroller.dispatchEvent(touchEvent('touchmove', [[120, 140]]))
    await nextTick()

    expect(zoom()).toBe(1)
  })
})

describe('useSchemeMapZoom: кнопки ±', () => {
  it('уменьшает схему до 50%, а первым шагом возвращает весь этаж', async () => {
    const { zoom, zoomIn, zoomOut, canZoomOut } = await mountScroller()

    for (let step = 0; step < 8 && canZoomOut(); step += 1) {
      zoomOut()
    }
    await nextTick()

    expect(zoom()).toBe(0.5)

    zoomIn()
    await nextTick()

    expect(zoom()).toBe(1)
  })
})
