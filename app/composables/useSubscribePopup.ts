import type { SubscribePopupContent } from '#shared/types/subscribePopup'
import { subscribePopup } from '~/data/subscribePopup'

/** Метка сессии: после закрытия попап не открывается сам до конца визита. */
const CLOSED_STORAGE_KEY = 'subscribe-popup-closed'

/** Задержка автооткрытия по макету — 5 секунд на странице. */
const AUTOPEN_DELAY = 5000

/** Хранилище может быть недоступно (запрет cookies в браузере) — тогда метку не читаем и не пишем. */
function isClosedEarlier(): boolean {
  try {
    return sessionStorage.getItem(CLOSED_STORAGE_KEY) === '1'
  } catch {
    return false
  }
}

function rememberClosed(): void {
  try {
    sessionStorage.setItem(CLOSED_STORAGE_KEY, '1')
  } catch {
    // Без метки попап откроется при следующем заходе — это лучше, чем упавший обработчик.
  }
}

/** Содержимое попапа: `cta_max` из админки, иначе мок макета. */
export function useSubscribePopupContent(): ComputedRef<SubscribePopupContent> {
  const layout = useLayoutStore()
  const mediaSrc = useMediaSrc()

  return computed<SubscribePopupContent>(() => {
    const cta = layout.ctaMax

    if (!cta?.url) {
      return subscribePopup
    }

    return {
      ...subscribePopup,
      title: cta.title || subscribePopup.title,
      description: cta.description || subscribePopup.description,
      ctaHref: cta.url,
      /** Картинка API (`/storage/…`) идёт через ipx, как и в остальных попапах. */
      imageSrc: cta.imageSrc ? mediaSrc(cta.imageSrc, 480) : subscribePopup.imageSrc,
      imageAlt: cta.imageAlt || subscribePopup.imageAlt,
    }
  })
}

/**
 * Автооткрытие попапа на странице: через `delay` мс, если в этой сессии его ещё не закрывали.
 * Поверх уже открытого диалога не встаём — таймер досрочно отрабатывает во время меню или поиска.
 */
export function useSubscribePopupAutoOpen(delay = AUTOPEN_DELAY) {
  const content = useSubscribePopupContent()
  const open = ref(false)
  let timer: ReturnType<typeof setTimeout> | null = null

  function stopTimer(): void {
    if (timer !== null) {
      clearTimeout(timer)
      timer = null
    }
  }

  function close(): void {
    stopTimer()
    open.value = false
    rememberClosed()
  }

  onMounted(() => {
    if (isClosedEarlier()) {
      return
    }

    timer = setTimeout(() => {
      timer = null

      if (document.querySelector('[role="dialog"][aria-modal="true"]')) {
        return
      }

      open.value = true
    }, delay)
  })

  onBeforeUnmount(stopTimer)

  return { open, content, close }
}
