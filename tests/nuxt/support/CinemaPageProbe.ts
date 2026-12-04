import { defineComponent, h } from 'vue'
import CinemaPage from '~/pages/cinema/index.vue'

/**
 * Пробник страницы `/cinema`: сбрасывает payload `useFetch` перед рендером, иначе соседний
 * тест получает данные из кэша прошлого монтирования, а не от своего `registerEndpoint`.
 */
export const CinemaPageProbe = defineComponent({
  setup() {
    clearNuxtData()

    return () => h(CinemaPage)
  },
})
