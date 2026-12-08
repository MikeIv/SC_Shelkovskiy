import { defineComponent, h } from 'vue'
import RulesPage from '~/pages/rules.vue'

/**
 * Пробник страницы `/rules`: сбрасывает payload `useFetch` перед рендером, иначе соседний
 * тест получает данные из кэша прошлого монтирования, а не от своего `registerEndpoint`.
 */
export const RulesPageProbe = defineComponent({
  setup() {
    clearNuxtData()

    return () => h(RulesPage)
  },
})
