import { defineComponent, h } from 'vue'

/**
 * Пробник `useScrollLock`: блокировка живёт на `documentElement`, поэтому тест читает её
 * напрямую и не зависит от разметки модалок.
 */
export const ScrollLockProbe = defineComponent({
  props: {
    lockCalls: { type: Number, default: 1 },
  },
  setup(props) {
    const { lockScroll } = useScrollLock()

    for (let index = 0; index < props.lockCalls; index++) {
      lockScroll()
    }

    return () => h('div')
  },
})
