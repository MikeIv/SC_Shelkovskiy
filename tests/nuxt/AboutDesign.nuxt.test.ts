import { describe, expect, it, vi } from 'vitest'
import { mountSuspended } from '@nuxt/test-utils/runtime'
import AboutDesign from '~/components/about/Design.vue'

const base = {
  title: 'Дизайн от мирового бюро',
  description: 'Описание',
  stats: [{ id: 'height', value: '35 м', label: 'Высота здания' }],
  videoPosterSrc: 'https://cdn.example/poster.jpg',
  videoPosterAlt: 'Фасад ТРЦ «Щёлковский» — превью видео',
}

describe('AboutDesign', () => {
  it('по клику ставит embed Rutube вместо постера', async () => {
    const wrapper = await mountSuspended(AboutDesign, {
      props: {
        ...base,
        videoSrc: 'https://rutube.ru/video/183fc273777664853596acc6ba2cc884/',
      },
    })

    expect(wrapper.find('iframe').exists()).toBe(false)
    await wrapper.get('button[aria-label="Смотреть видео"]').trigger('click')

    const frame = wrapper.get('iframe')
    expect(frame.attributes('src')).toBe(
      'https://rutube.ru/play/embed/183fc273777664853596acc6ba2cc884/?autoplay=1',
    )
    expect(frame.attributes('title')).toBe('Видео: Дизайн от мирового бюро')
    expect(wrapper.find('img').exists()).toBe(false)
  })

  it('файл запускает своим плеером, неизвестную ссылку открывает отдельно', async () => {
    const file = await mountSuspended(AboutDesign, {
      props: { ...base, videoSrc: 'https://cdn.example/about.mp4' },
    })

    await file.get('button').trigger('click')
    expect(file.get('video').attributes('src')).toBe('https://cdn.example/about.mp4')

    const open = vi.spyOn(window, 'open').mockImplementation(() => null)
    const external = await mountSuspended(AboutDesign, {
      props: { ...base, videoSrc: 'https://example.invalid/film' },
    })

    await external.get('button').trigger('click')
    expect(open).toHaveBeenCalledWith(
      'https://example.invalid/film',
      '_blank',
      'noopener,noreferrer',
    )
    expect(external.find('iframe').exists()).toBe(false)
    open.mockRestore()
  })

  it('без ссылки не показывает кнопку', async () => {
    const wrapper = await mountSuspended(AboutDesign, {
      props: { ...base, videoSrc: '' },
    })

    expect(wrapper.find('button').exists()).toBe(false)
  })
})
