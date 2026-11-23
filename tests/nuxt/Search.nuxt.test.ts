import { describe, expect, it } from 'vitest'
import type { VueWrapper } from '@vue/test-utils'
import { mountSuspended } from '@nuxt/test-utils/runtime'
import UiSearch from '~/components/ui/Search.vue'

const options = [
  { value: '1', label: 'ASKONA', keywords: ['аскона', 'матрасы'] },
  { value: '2', label: 'ADAMAS' },
]

function suggestionLabels(wrapper: VueWrapper): string[] {
  return wrapper.findAll('[role="option"]').map((item) => item.text())
}

describe('UiSearch', () => {
  it('подсказывает бренд по кириллическому синониму', async () => {
    const wrapper = await mountSuspended(UiSearch, { props: { options } })
    await wrapper.find('input').setValue('аскона')

    expect(suggestionLabels(wrapper)).toEqual(['ASKONA'])
  })

  it('подсказывает бренд с опечаткой и латиницей по кириллическому названию', async () => {
    const wrapper = await mountSuspended(UiSearch, {
      props: { options: [{ value: '1', label: 'Аскона' }] },
    })

    await wrapper.find('input').setValue('асконна')
    expect(suggestionLabels(wrapper)).toEqual(['Аскона'])

    await wrapper.find('input').setValue('askona')
    expect(suggestionLabels(wrapper)).toEqual(['Аскона'])
  })

  it('не открывает список для пустого запроса', async () => {
    const wrapper = await mountSuspended(UiSearch, { props: { options } })

    expect(wrapper.findAll('[role="option"]')).toHaveLength(0)
  })
})
