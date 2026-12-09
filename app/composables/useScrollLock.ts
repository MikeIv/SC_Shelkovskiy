/**
 * Блокировка прокрутки страницы под оверлеем (модалки, попапы, панель фильтров).
 *
 * Вешается на `documentElement`, а не на `body`: от `overflow: hidden` классический скроллбар
 * исчезает, кадр страницы расширяется на его ширину и контент дёргается. Если скроллбар занимал
 * место, на время блокировки жёлоб оставляем занятым.
 *
 * `lockScroll`/`unlockScroll` — для тех, кому момент разблокировки нужен свой (например после
 * анимации закрытия); `setScrollLock` — форма с флагом для `watch`. Разблокировка на
 * размонтировании компонента выполняется сама.
 */
export function useScrollLock() {
  let previousOverflow = ''
  let previousGutter = ''
  let locked = false

  function lockScroll(): void {
    if (!import.meta.client || locked) {
      return
    }

    const root = document.documentElement
    const scrollbarWidth = window.innerWidth - root.clientWidth

    previousOverflow = root.style.overflow
    previousGutter = root.style.scrollbarGutter
    root.style.overflow = 'hidden'

    if (scrollbarWidth > 0) {
      root.style.scrollbarGutter = 'stable'
    }

    locked = true
  }

  function unlockScroll(): void {
    if (!import.meta.client || !locked) {
      return
    }

    const root = document.documentElement

    root.style.overflow = previousOverflow
    root.style.scrollbarGutter = previousGutter
    locked = false
  }

  function setScrollLock(value: boolean): void {
    if (value) {
      lockScroll()
      return
    }

    unlockScroll()
  }

  onScopeDispose(unlockScroll)

  return { lockScroll, unlockScroll, setScrollLock }
}
