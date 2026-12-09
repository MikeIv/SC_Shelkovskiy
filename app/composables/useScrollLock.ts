/**
 * Блокировка считается на страницу, а не на компонент: оверлеи открываются один поверх другого.
 * Исходный стиль запоминается до первого лока и возвращается после последнего — иначе закрытие
 * нижнего оверлея вернуло бы прокрутку под всё ещё открытым верхним.
 */
let activeLocks = 0
let savedOverflow = ''
let savedGutter = ''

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
  let locked = false

  function lockScroll(): void {
    if (!import.meta.client || locked) {
      return
    }

    if (activeLocks === 0) {
      const root = document.documentElement
      const scrollbarWidth = window.innerWidth - root.clientWidth

      savedOverflow = root.style.overflow
      savedGutter = root.style.scrollbarGutter
      root.style.overflow = 'hidden'

      if (scrollbarWidth > 0) {
        root.style.scrollbarGutter = 'stable'
      }
    }

    activeLocks += 1
    locked = true
  }

  function unlockScroll(): void {
    if (!import.meta.client || !locked) {
      return
    }

    locked = false
    activeLocks = Math.max(0, activeLocks - 1)

    if (activeLocks > 0) {
      return
    }

    const root = document.documentElement

    root.style.overflow = savedOverflow
    root.style.scrollbarGutter = savedGutter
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
