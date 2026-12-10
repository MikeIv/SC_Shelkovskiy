import type { Ref } from 'vue'
import type { SchemeFloorPlan, SchemeUnitBBox } from '#shared/types/scheme'

/** Ступени кнопок ±: один шаг — заметное, но не резкое приближение. */
const ZOOM_STEPS: readonly number[] = [0.5, 1, 1.5, 2, 2.5, 3, 4]
/** Этаж целиком: стартовый масштаб и возврат по сбросу. */
const BASE_ZOOM = 1
const MIN_ZOOM = ZOOM_STEPS[0] ?? BASE_ZOOM
const MAX_ZOOM = ZOOM_STEPS[ZOOM_STEPS.length - 1] ?? BASE_ZOOM
/** Какую долю свободной части схемы занимает помещение, к которому приблизились. */
const FOCUS_FILL = 0.7
/** Сдвиг указателя, после которого нажатие считается панорамированием, а не кликом. */
const DRAG_THRESHOLD = 4
const ZOOM_EPSILON = 0.001
/** Смена масштаба кнопкой ± и двойным кликом. */
const ZOOM_ANIMATION_MS = 240
/** Переход к помещению арендатора: масштаб и панорама одним движением. */
const FOCUS_ANIMATION_MS = 340
const ANIMATION_EASING = 'cubic-bezier(0.4, 0, 0.2, 1)'

/** Часть схемы, перекрытая попапом: в неё не целимся при приближении. */
export type SchemeZoomInset = {
  top: number
  bottom: number
}

type SchemeMapZoomOptions = {
  /** Перекрытие считается на стороне страницы: там живёт попап. */
  getInset?: () => SchemeZoomInset
}

type DragState = {
  pointerId: number
  startX: number
  startY: number
  startLeft: number
  startTop: number
  moved: boolean
}

/** Два пальца на схеме: расстояние между ними и масштаб в начале жеста. */
type PinchState = {
  distance: number
  zoom: number
}

type ViewState = {
  zoom: number
  left: number
  top: number
}

type SurfaceTransform = {
  scale: number
  x: number
  y: number
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value))
}

function clampZoom(value: number): number {
  return clamp(value, MIN_ZOOM, MAX_ZOOM)
}

function reduceMotion(): boolean {
  return (
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  )
}

/** Текущий `transform` подложки: остаток незакончившейся анимации масштаба. */
function readSurfaceTransform(face: HTMLElement): SurfaceTransform {
  const transform = getComputedStyle(face).transform
  const match = /^matrix\(([^)]+)\)$/.exec(transform)
  if (!match) {
    return { scale: 1, x: 0, y: 0 }
  }

  const [a, , , , e, f] = (match[1] ?? '').split(',').map((value) => Number.parseFloat(value))

  return { scale: a ?? 1, x: e ?? 0, y: f ?? 0 }
}

/**
 * Масштаб схемы этажа.
 *
 * Подложка растёт в размерах внутри прокручиваемой области, поэтому панорамирование
 * остаётся нативным (скролл, тачпад, клавиши), а SVG перерисовывается в большем
 * размере и не мылится. Выбранное помещение приближается до читаемого размера:
 * подписи и площади на плане нарисованы в координатах этажа и в масштабе «весь этаж»
 * на телефоне не читаются.
 *
 * Смена масштаба — один кадр раскладки и короткая анимация `transform` поверх неё:
 * новая раскладка сразу встаёт на место, а `transform` возвращает подложку к прежнему
 * виду и плавно отпускает. Так масштаб и панорама идут одним движением, без рывка
 * «сначала размер, потом прокрутка», и всё считается на композиторе.
 *
 * Масштаб меняют кнопки ±, двойной клик, колесо с Ctrl/⌘ и два пальца на тачскрине.
 *
 * `scrollerRef` вешается на прокручиваемую область, `data-scheme-surface` — на саму
 * подложку: по её ширине считается масштаб.
 */
export function useSchemeMapZoom(floor: Ref<SchemeFloorPlan>, options: SchemeMapZoomOptions = {}) {
  const scrollerRef = ref<HTMLElement | null>(null)
  const zoom = ref(BASE_ZOOM)
  const isPanning = ref(false)

  const zoomPercent = computed(() => Math.round(zoom.value * 100))
  const canZoomIn = computed(() => zoom.value < MAX_ZOOM - ZOOM_EPSILON)
  const canZoomOut = computed(() => zoom.value > MIN_ZOOM + ZOOM_EPSILON)

  let drag: DragState | null = null
  let pinch: PinchState | null = null
  let pendingFocus: SchemeUnitBBox | null = null
  let suppressClick = false
  let wheelFrame: number | null = null
  let pendingWheel: { zoom: number; x: number; y: number } | null = null
  let zoomAnimation: Animation | null = null
  let surfaceEl: HTMLElement | null = null

  /** Подложку ищем один раз: `querySelector` на каждое движение колеса не нужен. */
  function surface(): HTMLElement | null {
    if (surfaceEl?.isConnected) {
      return surfaceEl
    }

    surfaceEl = scrollerRef.value?.querySelector<HTMLElement>('[data-scheme-surface]') ?? null

    return surfaceEl
  }

  /** Пикселей на единицу плана при 100%: от него считаем размер помещения и цели. */
  function basePixelsPerUnit(): number | null {
    const face = surface()
    if (!face || zoom.value <= 0) {
      return null
    }

    // `offsetWidth` — размер раскладки: `getBoundingClientRect` учитывает transform анимации.
    const width = face.offsetWidth / zoom.value

    return width > 0 ? width / floor.value.width : null
  }

  function readView(): ViewState | null {
    const scroller = scrollerRef.value
    if (!scroller) {
      return null
    }

    return { zoom: zoom.value, left: scroller.scrollLeft, top: scroller.scrollTop }
  }

  function setScroll(left: number, top: number): void {
    const scroller = scrollerRef.value
    if (!scroller) {
      return
    }

    scroller.scrollLeft = Math.max(0, left)
    scroller.scrollTop = Math.max(0, top)
  }

  function cancelZoomAnimation(): void {
    zoomAnimation?.cancel()
    zoomAnimation = null
  }

  /**
   * Переход от текущего вида к `to` через `transform` подложки. В начале анимации
   * подложка выглядит точно как прежде (даже если прокрутка у края обрезалась),
   * в конце transform снимается — остаётся целевая раскладка.
   */
  function animateView(from: ViewState, to: ViewState, duration: number): void {
    const face = surface()
    if (!face || typeof face.animate !== 'function' || reduceMotion()) {
      cancelZoomAnimation()
      return
    }

    const current = readSurfaceTransform(face)
    const scale = current.scale * (from.zoom / to.zoom)
    const x = current.x + to.left - from.left
    const y = current.y + to.top - from.top

    if (Math.abs(scale - 1) < ZOOM_EPSILON && Math.abs(x) < 0.5 && Math.abs(y) < 0.5) {
      cancelZoomAnimation()
      return
    }

    zoomAnimation?.cancel()
    face.style.transformOrigin = '0 0'
    zoomAnimation = face.animate(
      [
        { transform: `translate(${x}px, ${y}px) scale(${scale})` },
        { transform: 'translate(0px, 0px) scale(1)' },
      ],
      { duration, easing: ANIMATION_EASING },
    )
    zoomAnimation.onfinish = (): void => {
      zoomAnimation = null
    }
  }

  /**
   * Переход из уже прочитанного вида `from` в `target`/`left`/`top`.
   * `requestedDuration: 0` — сразу, без анимации (смена этажа, сброс при монтировании).
   */
  function applyFrom(
    from: ViewState,
    targetZoom: number,
    left: number,
    top: number,
    requestedDuration: number,
  ): void {
    const target = clampZoom(targetZoom)

    /**
     * Ниже 100% схема центрируется в области (CSS), то есть меняется раскладка:
     * transform от прежнего вида на такой кадр не ложится — шаг делаем без анимации.
     */
    const wasBelowBase = from.zoom < BASE_ZOOM
    const belowBase = target < BASE_ZOOM
    const duration = wasBelowBase === belowBase ? requestedDuration : 0
    const sameZoom = Math.abs(target - from.zoom) < ZOOM_EPSILON
    const samePosition = Math.abs(left - from.left) < 1 && Math.abs(top - from.top) < 1

    if (duration <= 0) {
      cancelZoomAnimation()
    }

    if (sameZoom && samePosition) {
      return
    }

    zoom.value = target
    void nextTick(() => {
      setScroll(left, top)
      const to = readView()
      if (to && duration > 0) {
        animateView(from, to, duration)
      }
    })
  }

  function applyView(targetZoom: number, left: number, top: number, duration: number): void {
    const from = readView()
    if (from) {
      applyFrom(from, targetZoom, left, top, duration)
    }
  }

  /** Скролл, центрирующий этаж в масштабе `targetZoom` (на телефоне он шире области). */
  function centeredScroll(targetZoom: number): { left: number; top: number } {
    const scroller = scrollerRef.value
    const face = surface()
    if (!scroller || !face) {
      return { left: 0, top: 0 }
    }

    // `offsetWidth`/`offsetHeight` — размер раскладки: `getBoundingClientRect`
    // учитывает transform незакончившейся анимации.
    const ratio = targetZoom / zoom.value

    return {
      left: Math.max(0, (face.offsetWidth * ratio - scroller.clientWidth) / 2),
      top: Math.max(0, (face.offsetHeight * ratio - scroller.clientHeight) / 2),
    }
  }

  function centerMap(): void {
    const target = centeredScroll(zoom.value)
    applyView(zoom.value, target.left, target.top, 0)
  }

  /** Меняет масштаб, оставляя точку `x`/`y` области на месте. */
  function setZoomAt(nextZoom: number, x: number, y: number, animate: boolean): void {
    const from = readView()
    if (!from) {
      return
    }

    const target = clampZoom(nextZoom)
    if (Math.abs(target - from.zoom) < ZOOM_EPSILON) {
      return
    }

    const ratio = target / from.zoom
    const left = (from.left + x) * ratio - x
    const top = (from.top + y) * ratio - y

    applyFrom(from, target, left, top, animate ? ZOOM_ANIMATION_MS : 0)
  }

  /** Следующая ступень в нужную сторону; без копирования массива ступеней. */
  function nextStep(direction: -1 | 1): number | undefined {
    if (direction > 0) {
      return ZOOM_STEPS.find((step) => step > zoom.value + ZOOM_EPSILON)
    }

    let previous: number | undefined
    for (const step of ZOOM_STEPS) {
      if (step >= zoom.value - ZOOM_EPSILON) {
        break
      }
      previous = step
    }

    return previous
  }

  function stepZoom(direction: -1 | 1): void {
    const next = nextStep(direction)

    if (next === undefined) {
      return
    }

    const center = freeCenter()
    setZoomAt(next, center.x, center.y, true)
  }

  function zoomIn(): void {
    stepZoom(1)
  }

  function zoomOut(): void {
    stepZoom(-1)
  }

  /** Возвращает весь этаж; `animate: false` — смена этажа и режима, там анимация лишняя. */
  function resetZoom(animate = true): void {
    const target = centeredScroll(BASE_ZOOM)
    applyView(BASE_ZOOM, target.left, target.top, animate ? ZOOM_ANIMATION_MS : 0)
  }

  /** Центр свободной от попапа части схемы: вокруг него растёт масштаб. */
  function freeCenter(): { x: number; y: number } {
    const scroller = scrollerRef.value
    if (!scroller) {
      return { x: 0, y: 0 }
    }

    const inset = options.getInset?.() ?? { top: 0, bottom: 0 }
    const height = Math.max(scroller.clientHeight - inset.top - inset.bottom, 1)

    return { x: scroller.clientWidth / 2, y: inset.top + height / 2 }
  }

  /**
   * Приближает помещение до читаемого размера и центрирует его в свободной части
   * схемы: попап арендатора не должен закрывать то, что выбрали.
   */
  function zoomToUnit(bbox: SchemeUnitBBox, animate = true): void {
    const scroller = scrollerRef.value
    const base = basePixelsPerUnit()
    if (!scroller || !base) {
      // Ссылка из каталога применяется до первого кадра, когда прокручиваемой
      // области ещё нет: отложим приближение до появления ref.
      pendingFocus = bbox
      return
    }

    const inset = options.getInset?.() ?? { top: 0, bottom: 0 }
    const width = scroller.clientWidth
    const height = Math.max(scroller.clientHeight - inset.top - inset.bottom, 1)
    const unitWidth = bbox.width * base
    const unitHeight = bbox.height * base
    if (unitWidth <= 0 || unitHeight <= 0) {
      return
    }

    const target = clampZoom(
      Math.min((width * FOCUS_FILL) / unitWidth, (height * FOCUS_FILL) / unitHeight),
    )
    const scale = base * target
    const left = (bbox.x + bbox.width / 2) * scale - width / 2
    const top = (bbox.y + bbox.height / 2) * scale - (inset.top + height / 2)

    applyView(target, left, top, animate ? FOCUS_ANIMATION_MS : 0)
  }

  function pointerPosition(event: MouseEvent): { x: number; y: number } | null {
    const scroller = scrollerRef.value
    if (!scroller) {
      return null
    }

    const rect = scroller.getBoundingClientRect()

    return {
      x: clamp(event.clientX - rect.left, 0, scroller.clientWidth),
      y: clamp(event.clientY - rect.top, 0, scroller.clientHeight),
    }
  }

  /** Ctrl/⌘ + колесо и пинч тачпада (браузер шлёт их как колесо с модификатором). */
  function onWheel(event: WheelEvent): void {
    if ((!event.ctrlKey && !event.metaKey) || event.deltaY === 0) {
      return
    }

    const position = pointerPosition(event)
    if (!position) {
      return
    }

    event.preventDefault()
    pendingWheel = {
      zoom: zoom.value * Math.exp(-event.deltaY * 0.002),
      ...position,
    }

    wheelFrame ??= window.requestAnimationFrame(() => {
      wheelFrame = null
      if (!pendingWheel) {
        return
      }

      const { zoom: next, x, y } = pendingWheel
      pendingWheel = null
      setZoomAt(next, x, y, false)
    })
  }

  function onDoubleClick(event: MouseEvent): void {
    const target = event.target
    if (target instanceof Element && target.closest('[data-unit], [data-amenity]')) {
      return
    }

    const position = pointerPosition(event)
    if (!position) {
      return
    }

    const next = ZOOM_STEPS.find((step) => step > zoom.value + ZOOM_EPSILON) ?? MAX_ZOOM
    setZoomAt(next, position.x, position.y, true)
  }

  /** Середина и расстояние между двумя пальцами — в координатах прокручиваемой области. */
  function touchPair(event: TouchEvent): { distance: number; x: number; y: number } | null {
    const scroller = scrollerRef.value
    const first = event.touches.item(0)
    const second = event.touches.item(1)
    if (!scroller || !first || !second) {
      return null
    }

    const distance = Math.hypot(second.clientX - first.clientX, second.clientY - first.clientY)
    if (distance <= 0) {
      return null
    }

    const rect = scroller.getBoundingClientRect()

    return {
      distance,
      x: clamp((first.clientX + second.clientX) / 2 - rect.left, 0, scroller.clientWidth),
      y: clamp((first.clientY + second.clientY) / 2 - rect.top, 0, scroller.clientHeight),
    }
  }

  /**
   * Два пальца на тачскрине — масштаб вокруг их середины. Одиночное касание остаётся
   * нативным скроллом: `touch-action: pan-x pan-y` отдаёт жест схеме, а не браузеру.
   */
  function startPinch(event: TouchEvent): void {
    const pair = touchPair(event)
    if (!pair) {
      pinch = null
      return
    }

    // Жест считается от текущего масштаба — незакончившейся анимации здесь не место.
    cancelZoomAnimation()
    pinch = { distance: pair.distance, zoom: zoom.value }
  }

  function movePinch(event: TouchEvent): void {
    if (!pinch) {
      return
    }

    const pair = touchPair(event)
    if (!pair) {
      pinch = null
      return
    }

    // Иначе браузер приблизит страницу целиком, а схема останется прежней.
    event.preventDefault()
    setZoomAt(pinch.zoom * (pair.distance / pinch.distance), pair.x, pair.y, false)
  }

  function endPinch(event: TouchEvent): void {
    if (event.touches.length < 2) {
      pinch = null
    }
  }

  function startDrag(event: PointerEvent): void {
    const scroller = scrollerRef.value
    suppressClick = false

    if (
      !scroller ||
      drag ||
      event.pointerType !== 'mouse' ||
      event.button !== 0 ||
      zoom.value <= MIN_ZOOM
    ) {
      return
    }

    // Панорамирование начинается с новой точки — незакончившейся анимации здесь не место.
    cancelZoomAnimation()
    drag = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      startLeft: scroller.scrollLeft,
      startTop: scroller.scrollTop,
      moved: false,
    }
    window.addEventListener('pointermove', moveDrag)
    window.addEventListener('pointerup', finishDrag)
    window.addEventListener('pointercancel', cancelDrag)
  }

  function moveDrag(event: PointerEvent): void {
    const scroller = scrollerRef.value
    if (!scroller || !drag || event.pointerId !== drag.pointerId) {
      return
    }

    const dx = event.clientX - drag.startX
    const dy = event.clientY - drag.startY

    if (!drag.moved) {
      if (Math.hypot(dx, dy) < DRAG_THRESHOLD) {
        return
      }

      drag.moved = true
      isPanning.value = true
      event.preventDefault()
    }

    scroller.scrollLeft = drag.startLeft - dx
    scroller.scrollTop = drag.startTop - dy
  }

  function stopDragListeners(): void {
    window.removeEventListener('pointermove', moveDrag)
    window.removeEventListener('pointerup', finishDrag)
    window.removeEventListener('pointercancel', cancelDrag)
    isPanning.value = false
  }

  function finishDrag(event?: PointerEvent): void {
    if (event && drag && event.pointerId !== drag.pointerId) {
      return
    }

    const moved = drag?.moved ?? false
    drag = null
    stopDragListeners()

    if (moved) {
      suppressClick = true
    }
  }

  function cancelDrag(event: PointerEvent): void {
    if (drag && event.pointerId !== drag.pointerId) {
      return
    }

    drag = null
    stopDragListeners()
  }

  /** Панорамирование не должно превращаться в клик по помещению. */
  function onClickCapture(event: MouseEvent): void {
    if (!suppressClick) {
      return
    }

    suppressClick = false
    event.preventDefault()
    event.stopPropagation()
  }

  watch(
    scrollerRef,
    (scroller, previous) => {
      previous?.removeEventListener('wheel', onWheel)
      previous?.removeEventListener('pointerdown', startDrag)
      previous?.removeEventListener('dblclick', onDoubleClick)
      previous?.removeEventListener('click', onClickCapture, true)
      previous?.removeEventListener('touchstart', startPinch)
      previous?.removeEventListener('touchmove', movePinch)
      previous?.removeEventListener('touchend', endPinch)
      previous?.removeEventListener('touchcancel', endPinch)

      scroller?.addEventListener('wheel', onWheel, { passive: false })
      scroller?.addEventListener('pointerdown', startDrag)
      scroller?.addEventListener('dblclick', onDoubleClick)
      scroller?.addEventListener('click', onClickCapture, true)
      scroller?.addEventListener('touchstart', startPinch, { passive: true })
      scroller?.addEventListener('touchmove', movePinch, { passive: false })
      scroller?.addEventListener('touchend', endPinch)
      scroller?.addEventListener('touchcancel', endPinch)

      if (scroller && pendingFocus) {
        const pending = pendingFocus
        pendingFocus = null
        zoomToUnit(pending, false)
      }
    },
    { flush: 'post', immediate: true },
  )

  onBeforeUnmount(() => {
    finishDrag()
    pinch = null
    cancelZoomAnimation()
    if (wheelFrame !== null) {
      window.cancelAnimationFrame(wheelFrame)
      wheelFrame = null
    }
  })

  return {
    scrollerRef,
    zoom,
    zoomPercent,
    canZoomIn,
    canZoomOut,
    isPanning,
    zoomIn,
    zoomOut,
    resetZoom,
    centerMap,
    zoomToUnit,
  }
}
